import { getSandbox, Sandbox } from '@cloudflare/sandbox'
import {
  authenticateRequest,
  handleGitHubAuthCallback,
  handleGitHubAuthStart,
  jsonResponse,
  readRecord
} from './auth'
import { handleBillingCheckout, handleBillingPortal, handleStripeWebhook } from './billing-routes'
import {
  CloudLedger,
  hourlyRateCentsForSize,
  type ManagedPlan,
  type ManagedSandboxRecord
} from './ledger'
import { handlePreviewProxy, renderBillingResultPage } from './preview'

export { CloudLedger, Sandbox }

const MAX_UPLOAD_BYTES = 64 * 1024 * 1024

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
    awakeSince: rec.awakeSince ? Date.parse(rec.awakeSince) : null,
    sleepsAt: rec.sleepsAt ? Date.parse(rec.sleepsAt) : null,
    monthDollars: Number((rec.monthCents / 100).toFixed(2)),
    previewUrl: `${baseUrl}/preview/${encodeURIComponent(rec.id)}/`
  }
}

export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    const ledger = ledgerStub(env)
    const { toSleep } = await ledger.meterActiveSandboxes(Date.now())
    await Promise.allSettled(
      toSleep.map(async (sandboxId) => {
        await getSandbox(env.SANDBOX, sandboxId)
          .destroy()
          .catch(() => undefined)
      })
    )
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname

    if (request.method === 'GET' && path === '/v1/health') {
      return jsonResponse({ ok: true, service: 'ceruden-cloud' })
    }
    if (request.method === 'GET' && path === '/billing/success') {
      return renderBillingResultPage('success')
    }
    if (request.method === 'GET' && path === '/billing/cancel') {
      return renderBillingResultPage('cancel')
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
    if (path.startsWith('/preview/')) {
      const preview = await handlePreviewProxy(request, url, env)
      if (preview) {
        return preview
      }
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
      return handleBillingCheckout(request, user, env)
    }
    if (request.method === 'POST' && path === '/v1/billing/portal') {
      return handleBillingPortal(user, env)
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
      const id =
        typeof body.id === 'string' && body.id.trim()
          ? body.id.trim()
          : `cc-${crypto.randomUUID().slice(0, 12)}`
      const size = typeof body.size === 'string' ? body.size : 'default'
      const stopAfterSeconds =
        typeof body.sleepAfterSeconds === 'number'
          ? body.sleepAfterSeconds
          : typeof body.stopAfterSeconds === 'number'
            ? body.stopAfterSeconds
            : null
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
      if (bytes.byteLength > MAX_UPLOAD_BYTES) {
        return jsonResponse({ error: 'File exceeds 64 MiB upload limit.' }, 413)
      }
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
      const quotedRoot = JSON.stringify(projectRoot)
      const start = await sandbox.exec(
        `(ceruden-ide serve --recipe-json --project-root ${quotedRoot} --port 0 || ceru serve --recipe-json --project-root ${quotedRoot} --port 0)`,
        { cwd: projectRoot }
      )
      const rawOut = `${start.stdout ?? ''}\n${start.stderr ?? ''}`
      let pairingCode: string | null = null
      const lastLine = (start.stdout ?? '').trim().split(/\r?\n/).at(-1) ?? ''
      if (lastLine.startsWith('{')) {
        try {
          const parsed = readRecord(JSON.parse(lastLine))
          const conn = readRecord(parsed.connection)
          if (typeof parsed.pairingCode === 'string' && parsed.pairingCode) {
            pairingCode = parsed.pairingCode
          } else if (typeof conn.pairingCode === 'string' && conn.pairingCode) {
            pairingCode = conn.pairingCode
          }
        } catch {
          pairingCode = null
        }
      }
      pairingCode ??=
        rawOut
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find((line) => line.startsWith('ceruden://pair')) ?? null
      if (!pairingCode) {
        return jsonResponse(
          { error: start.stderr || 'Sandbox could not start ceruden-ide serve pairing daemon.' },
          502
        )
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
