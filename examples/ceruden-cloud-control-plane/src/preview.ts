import { getSandbox, type Sandbox } from '@cloudflare/sandbox'
import { authenticateRequest, jsonResponse, type AuthEnv } from './auth'
import type { CloudLedger } from './ledger'

export type PreviewEnv = AuthEnv & {
  SANDBOX: DurableObjectNamespace<Sandbox>
  LEDGER: DurableObjectNamespace<CloudLedger>
}

export function renderBillingResultPage(status: 'success' | 'cancel'): Response {
  const title = status === 'success' ? 'Ceruden Cloud credits added' : 'Checkout canceled'
  const body =
    status === 'success'
      ? 'Your Stripe payment succeeded and your credits are live in Ceruden. You can close this tab and return to Ceruden.'
      : 'No charges were made. You can return to Ceruden Settings anytime to add credits.'
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#0b0c10;color:#f5f6f8;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:420px;padding:32px;border:1px solid #262934;border-radius:14px;background:#13151c}a.btn{display:inline-block;margin-top:16px;padding:10px 16px;border-radius:8px;background:#fff;color:#0b0c10;font-weight:600;text-decoration:none}</style></head>
<body><main><h1>${title}</h1><p>${body}</p><a class="btn" href="ceruden://">Return to Ceruden</a></main></body></html>`
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store'
    }
  })
}

function renderWakingPage(): Response {
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>Waking preview…</title>
<style>body{font-family:system-ui,sans-serif;background:#0b0c10;color:#f5f6f8;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:400px;padding:28px;border:1px solid #262934;border-radius:14px;background:#13151c;text-align:center}</style></head>
<body><main><h1>Waking your cloud computer…</h1><p>This preview will reload automatically in 2 seconds once the dev server is listening.</p></main></body></html>`
  return new Response(html, {
    status: 503,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'retry-after': '2',
      'cache-control': 'no-store'
    }
  })
}

/**
 * Authenticated durable preview proxy (`/preview/:sandboxId/*`):
 * auto-wakes sleeping sandboxes (when credits > 0) and forwards traffic
 * to the sandbox dev server without leaking Ceruden session headers.
 */
export async function handlePreviewProxy(
  request: Request,
  url: URL,
  env: PreviewEnv
): Promise<Response | null> {
  const match = url.pathname.match(/^\/preview\/([^/]+)(\/.*)?$/)
  if (!match) {
    return null
  }
  const sandboxId = decodeURIComponent(match[1])
  const restPath = match[2] || '/'
  const ledger = env.LEDGER.get(env.LEDGER.idFromName('global'))
  const record = await ledger.getSandbox(sandboxId)
  if (!record) {
    return jsonResponse({ error: 'Preview sandbox not found.' }, 404)
  }

  // Require Bearer token or `?token=` session query parameter matching the sandbox owner.
  const queryToken = url.searchParams.get('token')?.trim() ?? ''
  const user = queryToken
    ? await ledger.getUserBySession(queryToken)
    : await authenticateRequest(request, env)
  if (!user || user.id !== record.userId) {
    return jsonResponse({ error: 'Unauthorized preview access.' }, 401)
  }

  const sandbox = getSandbox(env.SANDBOX, sandboxId)
  if (record.state === 'asleep') {
    if (user.balanceCents <= 0) {
      return jsonResponse(
        { error: 'Out of Ceruden Cloud credits. Add credits to wake preview.' },
        402
      )
    }
    await sandbox.exec('true').catch(() => undefined)
    await ledger.settleSandboxUsage(sandboxId, 'on')
    return renderWakingPage()
  }

  const portParam = Number.parseInt(url.searchParams.get('port') ?? '', 10)
  const port =
    Number.isFinite(portParam) && portParam > 0 && portParam < 65536
      ? portParam
      : record.previewPort
  const forwardHeaders = new Headers(request.headers)
  forwardHeaders.delete('authorization')
  forwardHeaders.delete('cookie')
  const targetUrl = new URL(restPath, `http://127.0.0.1:${port}`)
  url.searchParams.forEach((v, k) => {
    if (k !== 'token' && k !== 'port') {
      targetUrl.searchParams.set(k, v)
    }
  })

  try {
    const proxied = await sandbox.fetch(
      new Request(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders,
        ...(request.method !== 'GET' && request.method !== 'HEAD' ? { body: request.body } : {})
      })
    )
    const headers = new Headers(proxied.headers)
    headers.set('x-content-type-options', 'nosniff')
    return new Response(proxied.body, { status: proxied.status, headers })
  } catch {
    return renderWakingPage()
  }
}
