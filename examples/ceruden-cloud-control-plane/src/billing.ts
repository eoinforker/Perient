import { ledgerOf, maySubscribe, type Env } from './env'
import { errorResponse, jsonResponse, readJsonBody, readRecord, readString } from './http'
import type { Account } from './ledger-rows'
import { isPlanId, type PlanId } from './plans'
import { callStripe, isStripeSignatureValid, readSubscription } from './stripe'

function priceOf(env: Env, plan: PlanId): string | undefined {
  return plan === 'pro' ? env.STRIPE_PRICE_PRO : env.STRIPE_PRICE_CLOUD
}

function planOf(env: Env, priceId: string): PlanId | null {
  if (!priceId) {
    return null
  }
  return priceId === env.STRIPE_PRICE_PRO
    ? 'pro'
    : priceId === env.STRIPE_PRICE_CLOUD
      ? 'cloud'
      : null
}

export async function createCheckout(
  request: Request,
  account: Account,
  env: Env
): Promise<Response> {
  const { plan } = await readJsonBody(request)
  const price = isPlanId(plan) ? priceOf(env, plan) : undefined
  if (!env.STRIPE_SECRET_KEY || !price || !maySubscribe(env, account)) {
    return errorResponse(403, 'not_open', 'Ceruden Cloud isn’t open to this account yet.')
  }
  if (account.plan) {
    return createPortal(account, env)
  }
  const session = await callStripe(env.STRIPE_SECRET_KEY, '/checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': price,
    'line_items[0][quantity]': '1',
    client_reference_id: account.id,
    'subscription_data[metadata][user_id]': account.id,
    success_url: `${env.APP_BASE_URL}/billing/done`,
    cancel_url: `${env.APP_BASE_URL}/billing/cancelled`,
    ...(account.customerId ? { customer: account.customerId } : {})
  })
  return jsonResponse({ url: readString(session, 'url') })
}

export async function createPortal(account: Account, env: Env): Promise<Response> {
  if (!env.STRIPE_SECRET_KEY || !account.customerId) {
    return errorResponse(400, 'no_plan', 'You don’t have a Ceruden Cloud plan yet.')
  }
  const session = await callStripe(env.STRIPE_SECRET_KEY, '/billing_portal/sessions', {
    customer: account.customerId,
    return_url: `${env.APP_BASE_URL}/billing/done`
  })
  return jsonResponse({ url: readString(session, 'url') })
}

/** An event only says which subscription changed; what it is now is always read back from Stripe. */
export async function handleStripeEvent(request: Request, env: Env): Promise<Response> {
  if (!env.STRIPE_WEBHOOK_SECRET || !env.STRIPE_SECRET_KEY) {
    return errorResponse(503, 'not_open', 'Billing isn’t set up.')
  }
  const payload = await request.text()
  const signature = request.headers.get('stripe-signature') ?? ''
  if (!(await isStripeSignatureValid(payload, signature, env.STRIPE_WEBHOOK_SECRET))) {
    return errorResponse(400, 'bad_signature', 'Invalid signature.')
  }
  const event = readRecord(JSON.parse(payload))
  if (readString(event, 'type').startsWith('customer.subscription.')) {
    const id = readString(readRecord(readRecord(event.data).object), 'id')
    const current = readSubscription(
      await callStripe(env.STRIPE_SECRET_KEY, `/subscriptions/${encodeURIComponent(id)}`)
    )
    if (current.userId) {
      await ledgerOf(env).applySubscription({
        userId: current.userId,
        subscriptionId: current.id,
        customerId: current.customerId,
        plan: current.isPaid ? planOf(env, current.priceId) : null,
        periodStart: current.periodStart,
        periodEnd: current.periodEnd
      })
    }
  }
  return jsonResponse({ received: true })
}
