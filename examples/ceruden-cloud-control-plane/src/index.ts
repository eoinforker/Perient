import { getSandbox, Sandbox } from '@cloudflare/sandbox'
import {
  authenticateRequest,
  handleGitHubAuthCallback,
  handleGitHubAuthStart,
  jsonResponse,
  readRecord
} from './auth'
import {
  CloudLedger,
  hourlyRateCentsForSize,
  type ManagedPlan,
  type ManagedSandboxRecord
} from './ledger'
import {
  CREDIT_PACKS,
  createStripeCheckoutSession,
  createStripePortalSession,
  isCreditPackId,
  verifyStripeWebhookSignature
} from './stripe'

export { CloudLedger, Sandbox }

export type Env = {
  SANDBOX: DurableObjectNamespace<Sandbox>
  LEDGER: DurableObjectNamespace<CloudLedger>
  APP_BASE_URL: string
  STARTER_FREE_CREDITS_CENTS: string
  FREE_CONCURRENT_LIMIT: string
  PAID_CONCURRENT_LIMIT: string
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}

function ledgerStub(env: Env): DurableObjectStub<CloudLedger> {
  return env.LEDGER.get(env.LEDGER.idFromName('global'))
}

function concurrentLimitFor(env: Env, plan: ManagedPlan): number {
  const raw = plan === 'free' ? env.FREE_CONCURRENT_LIMIT : env.PAID_CONCURRENT_LIMIT
  const parsed = Number.parseInt(raw || (plan === 'free' ? '3' : '25'), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3
}

function serializeSandbox(env: Env, rec: ManagedSandboxRecord): Record<string, unknown> {
  const baseUrl = env.APP_BASE_URL.replace(/\/+$/, '')
  return {
    id: rec.id,
    name: rec.name,
    state: rec.state,
    size: rec.size,
    labels: rec.labels,
    awakeSince: rec.awakeSince,
    sleepsAt: rec.sleepsAt,
    monthDollars: Number((rec.monthCents / 100).toFixed(2)),
    previewUrl: `${baseUrl}/preview/${encodeURIComponent(rec.id)}/`
  }
}

async function handleStripeWebhook(request: Request, env: Env): Promise<Response> {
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
  if (event.type === 'checkout.session.completed' && eventId) {
    const obj = readRecord(readRecord(event.data).object)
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
  }
  return jsonResponse({ received: true })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'GET' && path === '/v1/health') {
      return jsonResponse({ ok: true, service: 'ceruden-cloud' })
    }
    if (request.method === 'GET' && path === '/auth/github') {
      return handleGitHubAuthStart(url, env)
    }
    if (request.method === 'GET' && path === '/auth/github/callback') {
      return handleGitHubAuthCallback(url, env)
    }
    if (request.method === 'POST' && path === '/v1/billing/webhook') {
      return handleStripeWebhook(request, env)
    }

    const user = await authenticateRequest(request, env)
    if (!user) {
      return jsonResponse({ error: 'Unauthorized. Sign in to Ceruden Cloud first.' }, 401)
    }
    const ledger = ledgerStub(env)

    if (request.method === 'GET' && path === '/v1/me') {
      const boxes = await ledger.listSandboxes(user.id)
      return jsonResponse({
        userId: user.id,
        handle: user.handle,
        email: user.email,
        avatarUrl: user.avatarUrl,
        plan: user.plan,
        balanceCents: user.balanceCents,
        activeSandboxes: boxes.filter((b) => b.state === 'on').length,
        maxConcurrentSandboxes: concurrentLimitFor(env, user.plan),
        billingEnabled: Boolean(env.STRIPE_SECRET_KEY)
      })
    }

    if (request.method === 'POST' && path === '/v1/billing/checkout') {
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

    if (request.method === 'POST' && path === '/v1/billing/portal') {
      if (!env.STRIPE_SECRET_KEY || !user.stripeCustomerId) {
        return jsonResponse(
          { error: 'No Stripe billing customer found yet. Add credits first.' },
          400
        )
      }
      const portal = await createStripePortalSession({
        stripeSecretKey: env.STRIPE_SECRET_KEY,
        stripeCustomerId: user.stripeCustomerId,
        returnUrl: env.APP_BASE_URL
      })
      return jsonResponse({ url: portal.url })
    }

    if (request.method === 'GET' && path === '/v1/sandboxes') {
      const boxes = await ledger.listSandboxes(user.id)
      return jsonResponse({ sandboxes: boxes.map((b) => serializeSandbox(env, b)) })
    }

    if (request.method === 'POST' && path === '/v1/sandboxes') {
      if (user.balanceCents <= 0) {
        return jsonResponse(
          {
            code: 'insufficient_credits',
            error: 'Out of Ceruden Cloud credits. Add credits to start a cloud computer.'
          },
          402
        )
      }
      const existing = await ledger.listSandboxes(user.id)
      const limit = concurrentLimitFor(env, user.plan)
      if (existing.filter((b) => b.state === 'on').length >= limit) {
        return jsonResponse(
          { code: 'concurrency_limit', error: `Concurrent sandbox limit reached (${limit}).` },
          429
        )
      }
      const body = readRecord(await request.json().catch(() => ({})))
      const id = `cc-${crypto.randomUUID().slice(0, 12)}`
      const size = typeof body.size === 'string' ? body.size : 'default'
      const stopAfterSeconds =
        typeof body.stopAfterSeconds === 'number' ? body.stopAfterSeconds : null
      const now = Date.now()
      const labels: Record<string, string> = {}
      for (const [k, v] of Object.entries(readRecord(body.labels))) {
        if (typeof v === 'string') {
          labels[k] = v
        }
      }
      const record: ManagedSandboxRecord = {
        id,
        userId: user.id,
        name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : id,
        size,
        hourlyRateCents: hourlyRateCentsForSize(size),
        state: 'on',
        labels,
        awakeSince: new Date(now).toISOString(),
        sleepsAt: stopAfterSeconds ? new Date(now + stopAfterSeconds * 1000).toISOString() : null,
        lastMeteredAt: now,
        monthCents: 0,
        previewPort: 3000
      }
      await ledger.upsertSandbox(record)
      await getSandbox(env.SANDBOX, id).exec('mkdir -p /workspace')
      return jsonResponse({ sandbox: serializeSandbox(env, record) }, 201)
    }

    const match = path.match(/^\/v1\/sandboxes\/([^/]+)(?:\/(sleep|wake|files|exec|connect))?$/)
    if (!match) {
      return jsonResponse({ error: 'Not found' }, 404)
    }
    const sandboxId = decodeURIComponent(match[1])
    const action = match[2] ?? ''
    const rec = await ledger.getSandbox(sandboxId)
    if (!rec || rec.userId !== user.id) {
      return jsonResponse({ error: 'Sandbox not found.' }, 404)
    }
    const sandbox = getSandbox(env.SANDBOX, sandboxId)

    if (request.method === 'GET' && !action) {
      return jsonResponse({ sandbox: serializeSandbox(env, rec) })
    }
    if (request.method === 'DELETE' && !action) {
      await sandbox.destroy().catch(() => undefined)
      await ledger.settleSandboxUsage(sandboxId, 'deleted')
      return new Response(null, { status: 204 })
    }
    if (request.method === 'POST' && action === 'sleep') {
      await ledger.settleSandboxUsage(sandboxId, 'asleep')
      return jsonResponse({ ok: true })
    }
    if (request.method === 'POST' && action === 'wake') {
      if (user.balanceCents <= 0) {
        return jsonResponse({ code: 'insufficient_credits', error: 'Out of credits.' }, 402)
      }
      await sandbox.exec('true')
      await ledger.settleSandboxUsage(sandboxId, 'on')
      return jsonResponse({ ok: true })
    }
    if (request.method === 'PUT' && action === 'files') {
      const targetPath = url.searchParams.get('path')
      if (!targetPath) {
        return jsonResponse({ error: 'Missing path query parameter' }, 400)
      }
      const bytes = new Uint8Array(await request.arrayBuffer())
      let binary = ''
      for (const byte of bytes) {
        binary += String.fromCharCode(byte)
      }
      await sandbox.writeFile(targetPath, btoa(binary), { encoding: 'base64' })
      return new Response(null, { status: 204 })
    }
    if (request.method === 'POST' && action === 'exec') {
      const body = readRecord(await request.json().catch(() => ({})))
      const res = await sandbox.exec(
        typeof body.command === 'string' ? body.command : '',
        typeof body.cwd === 'string' ? { cwd: body.cwd } : {}
      )
      return jsonResponse({
        exitCode: res.exitCode ?? (res.success ? 0 : 1),
        stdout: res.stdout ?? '',
        stderr: res.stderr ?? ''
      })
    }
    if (request.method === 'POST' && action === 'connect') {
      const body = readRecord(await request.json().catch(() => ({})))
      const projectRoot = typeof body.projectRoot === 'string' ? body.projectRoot : '/workspace'
      const start = await sandbox.exec(
        'cerudend --print-pairing-code || npx --yes @ceruden/cli serve --print-pairing-code',
        { cwd: projectRoot }
      )
      const pairingCode = `${start.stdout ?? ''}\n${start.stderr ?? ''}`
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.startsWith('ceruden://pair'))
      if (!pairingCode) {
        return jsonResponse({ error: 'Sandbox could not start cerudend pairing server.' }, 502)
      }
      const baseUrl = env.APP_BASE_URL.replace(/\/+$/, '')
      return jsonResponse({
        pairingCode,
        projectRoot,
        previewUrl: `${baseUrl}/preview/${encodeURIComponent(sandboxId)}/`
      })
    }
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }
}
