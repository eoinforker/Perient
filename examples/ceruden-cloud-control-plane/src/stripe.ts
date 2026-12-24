/**
 * Zero-dependency Web Crypto Stripe helpers for Cloudflare Workers.
 * Handles HMAC-SHA256 webhook verification, Checkout Sessions, and Customer Portal.
 */

export type CreditPackId =
  | 'credits_10'
  | 'credits_25'
  | 'credits_50'
  | 'pro_monthly'
  | 'team_monthly'

export type CreditPackDefinition = {
  id: CreditPackId
  label: string
  amountCents: number
  creditsGrantedCents: number
  mode: 'payment' | 'subscription'
  planAfterPurchase?: 'pro' | 'team'
}

export const CREDIT_PACKS: Record<CreditPackId, CreditPackDefinition> = {
  credits_10: {
    id: 'credits_10',
    label: 'Ceruden Cloud — $10 Compute Credits (~100 hrs)',
    amountCents: 1000,
    creditsGrantedCents: 1000,
    mode: 'payment'
  },
  credits_25: {
    id: 'credits_25',
    label: 'Ceruden Cloud — $25 Compute Credits (~250 hrs)',
    amountCents: 2500,
    creditsGrantedCents: 2500,
    mode: 'payment'
  },
  credits_50: {
    id: 'credits_50',
    label: 'Ceruden Cloud — $50 Compute Credits (~500 hrs)',
    amountCents: 5000,
    creditsGrantedCents: 5000,
    mode: 'payment'
  },
  pro_monthly: {
    id: 'pro_monthly',
    label: 'Ceruden Cloud Pro ($20/mo — includes $20 compute credits)',
    amountCents: 2000,
    creditsGrantedCents: 2000,
    mode: 'subscription',
    planAfterPurchase: 'pro'
  },
  team_monthly: {
    id: 'team_monthly',
    label: 'Ceruden Cloud Team ($49/seat/mo — includes $50 compute credits)',
    amountCents: 4900,
    creditsGrantedCents: 5000,
    mode: 'subscription',
    planAfterPurchase: 'team'
  }
}

export function isCreditPackId(value: unknown): value is CreditPackId {
  return typeof value === 'string' && Object.hasOwn(CREDIT_PACKS, value)
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Verifies a Stripe `Stripe-Signature` header (`t=...,v1=...`) with replay window check. */
export async function verifyStripeWebhookSignature(
  payload: string,
  signatureHeader: string,
  webhookSecret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) {
    return false
  }
  let timestamp: number | null = null
  const signatures: string[] = []
  for (const part of signatureHeader.split(',')) {
    const eq = part.indexOf('=')
    if (eq <= 0) {
      continue
    }
    const key = part.slice(0, eq).trim()
    const val = part.slice(eq + 1).trim()
    if (key === 't') {
      const parsed = Number.parseInt(val, 10)
      if (Number.isFinite(parsed)) {
        timestamp = parsed
      }
    } else if (key === 'v1' && val) {
      signatures.push(val.toLowerCase())
    }
  }
  if (timestamp === null || signatures.length === 0) {
    return false
  }
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false
  }
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signed = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${timestamp}.${payload}`)
  )
  const expected = bytesToHex(new Uint8Array(signed))
  return signatures.some((sig) => constantTimeEqualHex(sig, expected))
}

function readStringField(obj: unknown, key: string): string | null {
  if (typeof obj !== 'object' || obj === null) {
    return null
  }
  const value: unknown = Reflect.get(obj, key)
  return typeof value === 'string' ? value : null
}

export async function createStripeCheckoutSession(options: {
  stripeSecretKey: string
  userId: string
  email: string | null
  stripeCustomerId: string | null
  pack: CreditPackDefinition
  successUrl: string
  cancelUrl: string
}): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams()
  form.set('mode', options.pack.mode)
  form.set('success_url', options.successUrl)
  form.set('cancel_url', options.cancelUrl)
  form.set('client_reference_id', options.userId)
  form.set('metadata[user_id]', options.userId)
  form.set('metadata[pack_id]', options.pack.id)
  form.set('metadata[credits_cents]', String(options.pack.creditsGrantedCents))
  if (options.pack.planAfterPurchase) {
    form.set('metadata[plan]', options.pack.planAfterPurchase)
  }
  if (options.stripeCustomerId) {
    form.set('customer', options.stripeCustomerId)
  } else if (options.email) {
    form.set('customer_email', options.email)
  }
  form.set('line_items[0][quantity]', '1')
  form.set('line_items[0][price_data][currency]', 'usd')
  form.set('line_items[0][price_data][unit_amount]', String(options.pack.amountCents))
  form.set('line_items[0][price_data][product_data][name]', options.pack.label)
  if (options.pack.mode === 'subscription') {
    form.set('line_items[0][price_data][recurring][interval]', 'month')
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${options.stripeSecretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`Stripe Checkout failed (${res.status}): ${text.slice(0, 200)}`)
  }
  const parsed: unknown = JSON.parse(text)
  const id = readStringField(parsed, 'id')
  const url = readStringField(parsed, 'url')
  if (!id || !url) {
    throw new Error('Stripe Checkout returned an unexpected payload.')
  }
  return { id, url }
}

export async function createStripePortalSession(options: {
  stripeSecretKey: string
  stripeCustomerId: string
  returnUrl: string
}): Promise<{ url: string }> {
  const form = new URLSearchParams()
  form.set('customer', options.stripeCustomerId)
  form.set('return_url', options.returnUrl)
  const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${options.stripeSecretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form.toString()
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`Stripe Portal failed (${res.status}): ${text.slice(0, 200)}`)
  }
  const parsed: unknown = JSON.parse(text)
  const url = readStringField(parsed, 'url')
  if (!url) {
    throw new Error('Stripe Portal returned an unexpected payload.')
  }
  return { url }
}
