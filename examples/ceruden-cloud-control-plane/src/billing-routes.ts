import { jsonResponse, readRecord } from './auth'
import type { CloudLedger, ManagedPlan, UserRecord } from './ledger'
import {
  CREDIT_PACKS,
  createStripeCheckoutSession,
  createStripePortalSession,
  isCreditPackId,
  verifyStripeWebhookSignature
} from './stripe'

export type BillingEnv = {
  LEDGER: DurableObjectNamespace<CloudLedger>
  APP_BASE_URL: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}

function ledgerStub(env: BillingEnv): DurableObjectStub<CloudLedger> {
  return env.LEDGER.get(env.LEDGER.idFromName('global'))
}

export async function handleStripeWebhook(request: Request, env: BillingEnv): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    return jsonResponse({ error: 'Stripe webhook secret not configured.' }, 503)
  }
  const payload = await request.text()
  const sig = request.headers.get('stripe-signature') ?? ''
  if (!(await verifyStripeWebhookSignature(payload, sig, env.STRIPE_WEBHOOK_SECRET))) {
    return jsonResponse({ error: 'Invalid Stripe signature.' }, 400)
  }
  const event = readRecord(JSON.parse(payload))
  const eventId = typeof event.id === 'string' ? event.id : ''
  const obj = readRecord(readRecord(event.data).object)
  if (!eventId) {
    return jsonResponse({ received: true })
  }
  if (event.type === 'checkout.session.completed') {
    const meta = readRecord(obj.metadata)
    const userId =
      (typeof meta.user_id === 'string' && meta.user_id) ||
      (typeof obj.client_reference_id === 'string' ? obj.client_reference_id : '')
    const creditsCents = Number.parseInt(String(meta.credits_cents ?? '0'), 10)
    const planRaw = typeof meta.plan === 'string' ? meta.plan : undefined
    const plan: ManagedPlan | undefined =
      planRaw === 'pro' || planRaw === 'team' ? planRaw : undefined
    const customerId = typeof obj.customer === 'string' ? obj.customer : null
    if (userId && Number.isFinite(creditsCents) && creditsCents > 0) {
      await ledgerStub(env).applyStripeCredit({
        eventId,
        userId,
        creditsCents,
        stripeCustomerId: customerId,
        ...(plan ? { plan } : {})
      })
    }
  } else if (event.type === 'invoice.paid') {
    const customerId = typeof obj.customer === 'string' ? obj.customer : ''
    const amountPaid = Number(obj.amount_paid ?? 0)
    const billingReason = typeof obj.billing_reason === 'string' ? obj.billing_reason : ''
    if (customerId && billingReason === 'subscription_cycle' && amountPaid > 0) {
      await ledgerStub(env).applyStripeCustomerUpdate({
        eventId,
        stripeCustomerId: customerId,
        creditsCents: Math.round(amountPaid)
      })
    }
  } else if (event.type === 'customer.subscription.deleted') {
    const customerId = typeof obj.customer === 'string' ? obj.customer : ''
    if (customerId) {
      await ledgerStub(env).applyStripeCustomerUpdate({
        eventId,
        stripeCustomerId: customerId,
        creditsCents: 0,
        plan: 'free'
      })
    }
  }
  return jsonResponse({ received: true })
}

export async function handleBillingCheckout(
  request: Request,
  user: UserRecord,
  env: BillingEnv
): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse({ error: 'Stripe billing is not enabled on this control plane.' }, 503)
  }
  const body = readRecord(await request.json().catch(() => ({})))
  if (!isCreditPackId(body.pack)) {
    return jsonResponse({ error: 'Unknown credit pack or plan.' }, 400)
  }
  const baseUrl = env.APP_BASE_URL.replace(/\/+$/, '')
  const session = await createStripeCheckoutSession({
    stripeSecretKey: env.STRIPE_SECRET_KEY,
    userId: user.id,
    email: user.email,
    stripeCustomerId: user.stripeCustomerId,
    pack: CREDIT_PACKS[body.pack],
    successUrl: `${baseUrl}/billing/success`,
    cancelUrl: `${baseUrl}/billing/cancel`
  })
  return jsonResponse({ url: session.url, sessionId: session.id })
}

export async function handleBillingPortal(user: UserRecord, env: BillingEnv): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY || !user.stripeCustomerId) {
    return jsonResponse({ error: 'No Stripe billing customer found yet. Add credits first.' }, 400)
  }
  const portal = await createStripePortalSession({
    stripeSecretKey: env.STRIPE_SECRET_KEY,
    stripeCustomerId: user.stripeCustomerId,
    returnUrl: env.APP_BASE_URL
  })
  return jsonResponse({ url: portal.url })
}
