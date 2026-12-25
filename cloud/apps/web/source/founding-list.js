// The Ceruden Cloud founding list: join and leave by plain form post, so the page needs no script.
const EMAIL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/
const MAX_BODY_BYTES = 2048
const PLANS = ['cloud', 'pro', 'team']

export async function foundingList(request, env, path) {
  const url = new URL(request.url)
  const go = (to) =>
    new Response(null, { status: 303, headers: { Location: url.origin + to, 'Cache-Control': 'no-store' } })
  if (request.method !== 'POST') {
    return go('/pricing')
  }
  const origin = request.headers.get('Origin')
  if (origin && origin !== url.origin) {
    return new Response('Not allowed', { status: 403 })
  }
  const sender = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  if (env.LIST_LIMIT && !(await env.LIST_LIMIT.limit({ key: sender })).success) {
    return go('/founding-retry')
  }
  const body = await request.text()
  if (body.length > MAX_BODY_BYTES) {
    return go('/founding-retry')
  }
  const form = new URLSearchParams(body)
  const email = (form.get('email') ?? '').trim().toLowerCase()
  if (!EMAIL.test(email) || email.length > 254) {
    return go('/founding-retry')
  }
  try {
    if (path === '/founding/leave') {
      await env.LIST.delete(email)
      return go('/founding-left')
    }
    // People never see this field, so anything in it came from a bot.
    if (!form.get('website')) {
      const before = await env.LIST.get(email, 'json')
      const joined = before?.joined ?? new Date().toISOString().slice(0, 10)
      const plan = PLANS.find((id) => id === form.get('plan')) ?? before?.plan ?? 'cloud'
      await env.LIST.put(email, JSON.stringify({ joined, plan }))
    }
    return go('/founding-joined')
  } catch {
    return go('/founding-retry')
  }
}
