// Runs the real Worker against stand-ins for GitHub, Stripe and Boat. `npm test`.
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { Miniflare } from 'miniflare'

const BASE = 'https://cloud.test'
const HOUR = 3600
const boat = { machines: new Map(), calls: [], next: 1, failNext: null }
const stripe = new Map()
let gitHubUser = { id: 1, login: 'ana' }
let mf

const json = (body, status = 200) => Response.json(body, { status })

async function outbound(request) {
  const url = new URL(request.url)
  if (url.host === 'github.com') {
    return json({ access_token: 'gho_test' })
  }
  if (url.host === 'api.github.com') {
    return json(gitHubUser)
  }
  if (url.host === 'api.stripe.com') {
    const id = url.pathname.split('/').at(-1)
    return stripe.has(id) ? json(stripe.get(id)) : json({ url: 'https://checkout.stripe.com/x' })
  }
  assert.equal(url.host, 'boat.dev')
  assert.equal(request.headers.get('authorization'), 'Bearer boat_secret')
  const path = url.pathname.replace('/api/v1', '')
  const body = request.method === 'POST' || request.method === 'PATCH' ? await request.json() : null
  boat.calls.push(`${request.method} ${path}`)
  if (boat.failNext) {
    const status = boat.failNext
    boat.failNext = null
    return json({ code: 'boom', message: 'Boat trouble' }, status)
  }
  if (path === '/sandboxes' && request.method === 'POST') {
    const key = request.headers.get('idempotency-key')
    const made = [...boat.machines.values()].find((machine) => machine.key === key)
    const machine = made ?? {
      id: `sb_${boat.next++}`,
      key,
      state: 'ready',
      type: body.type,
      labels: body.labels,
      ttl: body.ttlSeconds,
      cost: { dollars: 9 }
    }
    boat.machines.set(machine.id, machine)
    return json({ sandbox: machine })
  }
  if (path === '/sandboxes') {
    return json({ sandboxes: [...boat.machines.values()] })
  }
  const [, , id, action] = path.split('/')
  const machine = boat.machines.get(id)
  if (!machine) {
    return json({ code: 'not_found', message: 'No' }, 404)
  }
  if (request.method === 'DELETE') {
    boat.machines.delete(id)
  }
  if (action === 'stop') {
    machine.state = 'archived'
  }
  if (action === 'resume' || request.method === 'PATCH') {
    machine.state = 'ready'
    machine.ttl = body.ttlSeconds
  }
  return json({ sandbox: machine, exitCode: 0 })
}

const call = (path, { token, method = 'GET', body, headers = {} } = {}) =>
  mf.dispatchFetch(`${BASE}${path}`, {
    method,
    redirect: 'manual',
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) })
  })

async function signIn(id, login) {
  gitHubUser = { id, login }
  const start = await call('/auth/github?state=desktop-state-1234567890')
  const state = new URL(start.headers.get('location')).searchParams.get('state')
  const done = await call(`/auth/github/callback?code=c&state=${state}`)
  const token = /t=(cer_[0-9a-f]{56})/.exec(await done.text())[1]
  const { userId } = await (await call('/v1/me', { token })).json()
  assert.equal((await call(`/auth/github/callback?code=c&state=${state}`)).status, 400)
  return { token, userId }
}

function sendStripeEvent(id, secret = 'whsec') {
  const body = JSON.stringify({
    id: 'evt',
    type: 'customer.subscription.updated',
    data: { object: { id } }
  })
  const at = Math.floor(Date.now() / 1000)
  const signature = createHmac('sha256', secret).update(`${at}.${body}`).digest('hex')
  return call('/v1/billing/webhook', {
    method: 'POST',
    body,
    headers: { 'stripe-signature': `t=${at},v1=${signature}` }
  })
}

async function subscribe(userId, price, changes = {}) {
  const now = Math.floor(Date.now() / 1000)
  stripe.set(`sub_${userId}`, {
    id: `sub_${userId}`,
    customer: `cus_${userId}`,
    status: 'active',
    metadata: { user_id: userId },
    items: {
      data: [
        {
          price: { id: price },
          current_period_start: now - 10,
          current_period_end: now + 30 * 24 * HOUR,
          ...changes.item
        }
      ]
    },
    ...changes.subscription
  })
  assert.equal((await sendStripeEvent(`sub_${userId}`)).status, 200)
}

const create = (token, key, ttlSeconds = HOUR, type = 'default') =>
  call('/v1/boat/sandboxes', {
    token,
    method: 'POST',
    headers: { 'idempotency-key': key },
    body: { type, ttlSeconds, labels: { ceruden: key, 'ceruden-cloud-user': 'usr_someone' } }
  })
const codeOf = async (response) => [response.status, (await response.json()).code]
const runCron = async () => (await mf.getWorker()).scheduled({ cron: '*/5 * * * *' })

before(async () => {
  const bundle = await build({
    entryPoints: [new URL('../src/index.ts', import.meta.url).pathname],
    bundle: true,
    format: 'esm',
    write: false,
    external: ['cloudflare:workers']
  })
  mf = new Miniflare({
    modules: true,
    script: bundle.outputFiles[0].text,
    compatibilityDate: '2026-04-01',
    durableObjects: { LEDGER: { className: 'CloudLedger', useSQLite: true } },
    outboundService: outbound,
    bindings: {
      APP_BASE_URL: BASE,
      BOAT_API_BASE: 'https://boat.dev/api/v1',
      SIZES: 'small,default',
      MAY_SUBSCRIBE: 'ana,ben',
      STRIPE_PRICE_CLOUD: 'price_cloud',
      STRIPE_PRICE_PRO: 'price_pro',
      BOAT_API_KEY: 'boat_secret',
      GITHUB_CLIENT_ID: 'id',
      GITHUB_CLIENT_SECRET: 'secret',
      STRIPE_SECRET_KEY: 'sk',
      STRIPE_WEBHOOK_SECRET: 'whsec'
    }
  })
})
after(() => mf.dispose())

test('nothing works without signing in or paying', async () => {
  assert.equal((await call('/v1/boat/sandboxes')).status, 401)
  assert.equal((await call('/v1/me', { token: `cer_${'0'.repeat(56)}` })).status, 401)
  const { token } = await signIn(10, 'zed')
  assert.deepEqual(await codeOf(await create(token, 'request-zed-1')), [402, 'no_plan'])
  const checkout = await call('/v1/billing/checkout', {
    token,
    method: 'POST',
    body: { plan: 'pro' }
  })
  assert.deepEqual(await codeOf(checkout), [403, 'not_open'])
  assert.equal(boat.machines.size, 0)
})

test('forged payment events are refused', async () => {
  assert.equal((await sendStripeEvent('sub_x', 'wrong')).status, 400)
})

test('one account can never see, use or take over another’s computer', async () => {
  const ana = await signIn(1, 'ana')
  const ben = await signIn(2, 'ben')
  await subscribe(ana.userId, 'price_cloud')
  await subscribe(ben.userId, 'price_cloud')
  const { sandbox } = await (await create(ana.token, 'request-ana-1')).json()
  assert.equal(sandbox.cost, undefined)
  const real = boat.machines.get(sandbox.id)
  assert.equal(real.labels['ceruden-cloud-user'], ana.userId)

  for (const [method, action] of [
    ['GET', ''],
    ['PATCH', ''],
    ['DELETE', ''],
    ['POST', '/stop'],
    ['POST', '/resume'],
    ['POST', '/sshkey'],
    ['POST', '/commands'],
    ['POST', '/files/upload-url']
  ]) {
    const path = `/v1/boat/sandboxes/${sandbox.id}${action}`
    const body = method === 'POST' || method === 'PATCH' ? { ttlSeconds: 600 } : undefined
    const stolen = await call(path, { token: ben.token, method, body })
    assert.equal(stolen.status, 404, `${method} ${action}`)
  }
  const list = await (await call('/v1/boat/sandboxes', { token: ben.token })).json()
  assert.deepEqual(list.sandboxes, [])
  // The same request key from someone else makes a different computer.
  const other = await (await create(ben.token, 'request-ana-1')).json()
  assert.notEqual(other.sandbox.id, sandbox.id)
  const traversal = await call(`/v1/boat/sandboxes/..%2F..%2Fme`, { token: ana.token })
  assert.equal(traversal.status, 404)
})

test('a retried create makes one computer, and a refused one gives its hours back', async () => {
  const { token, userId } = await signIn(3, 'cat')
  await subscribe(userId, 'price_cloud')
  boat.failNext = 500
  assert.equal((await create(token, 'request-cat-1', 24 * HOUR)).status, 500)
  const first = await (await create(token, 'request-cat-1', 24 * HOUR)).json()
  const second = await (await create(token, 'request-cat-1', 24 * HOUR)).json()
  assert.equal(first.sandbox.id, second.sandbox.id)
  boat.failNext = 422
  assert.equal((await create(token, 'request-cat-2', 24 * HOUR)).status, 422)
  assert.equal((await (await call('/v1/me', { token })).json()).on, 1)
})

test('computers that are on can never add up to more than the month’s hours', async () => {
  const { token, userId } = await signIn(4, 'dan')
  await subscribe(userId, 'price_pro')
  // Five at a time for up to 24 hours each, and the sixth is refused.
  const all = await Promise.all(
    Array.from({ length: 6 }, (_, index) => create(token, `request-dan-${index}`, 90 * HOUR))
  )
  const made = all.filter(({ status }) => status === 200)
  assert.equal(made.length, 5)
  for (const response of made) {
    const { sandbox } = await response.json()
    assert.equal(boat.machines.get(sandbox.id).ttl, 24 * HOUR)
  }
  const refused = all.find(({ status }) => status !== 200)
  assert.deepEqual(await codeOf(refused), [429, 'limit_reached'])
  assert.deepEqual(await codeOf(await create(token, 'request-dan-big', HOUR, 'xlarge')), [
    400,
    'machine_class_plan_required'
  ])
})

test('a sleeping computer can’t be used until it is woken on paid hours', async () => {
  const { token, userId } = await signIn(5, 'eve')
  await subscribe(userId, 'price_cloud')
  const { sandbox } = await (await create(token, 'request-eve-1')).json()
  const path = `/v1/boat/sandboxes/${sandbox.id}`
  const post = (action) => call(path + action, { token, method: 'POST', body: { ttlSeconds: 600 } })
  assert.equal((await post('/commands')).status, 200)
  assert.equal((await post('/stop')).status, 200)
  assert.deepEqual(await codeOf(await post('/commands')), [409, 'asleep'])
  assert.deepEqual(await codeOf(await post('/sshkey')), [409, 'asleep'])
  // Sleeping keeps the machine: its disk is what the customer’s work is on.
  assert.ok(boat.machines.has(sandbox.id))
  assert.equal((await post('/resume')).status, 200)
  assert.equal((await post('/commands')).status, 200)
})

test('an unpaid plan starts nothing new, and a check leaves paid computers alone', async () => {
  const { token, userId } = await signIn(6, 'fay')
  await subscribe(userId, 'price_cloud')
  const { sandbox } = await (await create(token, 'request-fay-1')).json()
  await runCron()
  assert.equal(boat.machines.get(sandbox.id).state, 'ready')
  await subscribe(userId, 'price_cloud', { subscription: { status: 'past_due' } })
  assert.equal((await (await call('/v1/me', { token })).json()).plan, null)
  assert.deepEqual(await codeOf(await create(token, 'request-fay-2')), [402, 'no_plan'])
})

test('computers nobody’s books know about are stopped', async () => {
  boat.machines.set('sb_stray', {
    id: 'sb_stray',
    state: 'ready',
    labels: { ceruden: 'lost', 'ceruden-cloud-user': 'usr_gone' }
  })
  boat.machines.set('sb_mine', { id: 'sb_mine', state: 'ready', labels: {} })
  await runCron()
  assert.equal(boat.machines.get('sb_stray').state, 'archived')
  assert.equal(boat.machines.get('sb_mine').state, 'ready')
})

test('signing out ends the session', async () => {
  const { token } = await signIn(7, 'gus')
  assert.equal((await call('/v1/session', { token, method: 'DELETE' })).status, 200)
  assert.equal((await call('/v1/me', { token })).status, 401)
})
