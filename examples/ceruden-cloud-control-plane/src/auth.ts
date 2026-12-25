import type { CloudLedger, UserRecord } from './ledger'

export type AuthEnv = {
  LEDGER: DurableObjectNamespace<CloudLedger>
  APP_BASE_URL: string
  STARTER_FREE_CREDITS_CENTS: string
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' }
  })
}

export function readRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return {}
  }
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value)) {
    out[k] = v
  }
  return out
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderDeepLinkLanding(deepLink: string, token: string): Response {
  const safeHref = escapeHtml(deepLink)
  const safeToken = escapeHtml(token)
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Signed in to Ceruden Cloud</title>
<meta http-equiv="refresh" content="0;url=${safeHref}">
<style>body{font-family:system-ui,sans-serif;background:#0b0c10;color:#f5f6f8;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:440px;padding:32px;border:1px solid #262934;border-radius:14px;background:#13151c}a.btn{display:inline-block;margin-top:16px;padding:10px 16px;border-radius:8px;background:#fff;color:#0b0c10;font-weight:600;text-decoration:none}code{display:block;margin-top:16px;padding:10px;border-radius:8px;background:#0b0c10;word-break:break-all;font-size:12px;color:#b8c0d4}</style></head>
<body><main>
<h1>You’re signed in to Ceruden Cloud</h1>
<p>Opening Ceruden desktop automatically. If nothing happened, click below or copy the token into Settings &rarr; Cloud computers.</p>
<a class="btn" href="${safeHref}">Open Ceruden</a>
<code>${safeToken}</code>
</main></body></html>`
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}

export async function authenticateRequest(
  request: Request,
  env: AuthEnv
): Promise<UserRecord | null> {
  const auth = request.headers.get('authorization') ?? ''
  if (!auth.startsWith('Bearer ')) {
    return null
  }
  const token = auth.slice('Bearer '.length).trim()
  if (!token) {
    return null
  }
  const ledger = env.LEDGER.get(env.LEDGER.idFromName('global'))
  return ledger.getUserBySession(token)
}

export async function handleGitHubAuthStart(url: URL, env: AuthEnv): Promise<Response> {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return jsonResponse({ error: 'GitHub OAuth is not configured on this server.' }, 503)
  }
  const desktopState = url.searchParams.get('state')?.trim() ?? ''
  const redirect = url.searchParams.get('redirect')?.trim() || 'ceruden://cloud/auth'
  if (!redirect.startsWith('ceruden://cloud/auth')) {
    return jsonResponse({ error: 'Invalid redirect URI.' }, 400)
  }
  const ledger = env.LEDGER.get(env.LEDGER.idFromName('global'))
  const oauthState = await ledger.createOAuthState(desktopState, redirect)
  const callbackUrl = `${env.APP_BASE_URL.replace(/\/+$/, '')}/auth/github/callback`
  const githubUrl = new URL('https://github.com/login/oauth/authorize')
  githubUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID)
  githubUrl.searchParams.set('redirect_uri', callbackUrl)
  githubUrl.searchParams.set('scope', 'read:user user:email')
  githubUrl.searchParams.set('state', oauthState)
  return Response.redirect(githubUrl.toString(), 302)
}

export async function handleGitHubAuthCallback(url: URL, env: AuthEnv): Promise<Response> {
  const code = url.searchParams.get('code')?.trim() ?? ''
  const state = url.searchParams.get('state')?.trim() ?? ''
  if (!code || !state || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return jsonResponse({ error: 'Invalid OAuth callback.' }, 400)
  }
  const ledger = env.LEDGER.get(env.LEDGER.idFromName('global'))
  const saved = await ledger.consumeOAuthState(state)
  if (!saved) {
    return jsonResponse({ error: 'OAuth state expired or already used.' }, 400)
  }
  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code
    })
  })
  const tokenBody = readRecord(await tokenRes.json().catch(() => ({})))
  const accessToken = typeof tokenBody.access_token === 'string' ? tokenBody.access_token : ''
  if (!accessToken) {
    return jsonResponse({ error: 'GitHub OAuth exchange failed.' }, 502)
  }
  const userRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'Ceruden-Cloud-Control-Plane'
    }
  })
  const ghUser = readRecord(await userRes.json().catch(() => ({})))
  const githubId = ghUser.id !== undefined ? String(ghUser.id) : ''
  const handle = typeof ghUser.login === 'string' ? ghUser.login : ''
  if (!githubId || !handle) {
    return jsonResponse({ error: 'Could not read GitHub profile.' }, 502)
  }
  const starterCreditsCents = Number.parseInt(env.STARTER_FREE_CREDITS_CENTS || '500', 10) || 500
  const { sessionToken } = await ledger.upsertGitHubUser({
    githubId,
    handle,
    email: typeof ghUser.email === 'string' ? ghUser.email : null,
    avatarUrl: typeof ghUser.avatar_url === 'string' ? ghUser.avatar_url : null,
    starterCreditsCents
  })
  const deepLink = new URL(saved.redirectUri)
  deepLink.searchParams.set('t', sessionToken)
  if (saved.desktopState) {
    deepLink.searchParams.set('s', saved.desktopState)
  }
  return renderDeepLinkLanding(deepLink.toString(), sessionToken)
}
