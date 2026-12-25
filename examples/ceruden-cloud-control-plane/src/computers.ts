// The part of Boat's API the app uses, answered only for computers the caller owns and hours they have.
import { ledgerOf, type Env } from './env'
import { errorResponse, jsonResponse, readJsonBody, readRecord, readString } from './http'
import type { StartRefusal, StartResult } from './ledger'
import type { Account } from './ledger-rows'
import { sizeOf } from './plans'

const OWNER_LABEL = 'ceruden-cloud-user'
/** The labels the app may set; anything else could pose as ours. */
const APP_LABELS = ['ceruden', 'ceruden-install']
const REQUEST_LABEL = 'ceruden'
/** Any state we don't know counts as on: a computer left running costs more than one stopped twice. */
const OFF_STATES = new Set(['archived', 'archiving', 'cancelled', 'error'])
const SHOWN_FIELDS = [
  'id',
  'state',
  'error',
  'dataExpiredAt',
  'name',
  'type',
  'archiveAfter',
  'awakeSince',
  'dataExpiresAt',
  'stop'
]

const REFUSALS: Record<StartRefusal, [number, string]> = {
  no_plan: [402, 'You need a Ceruden Cloud plan to start a computer.'],
  out_of_hours: [402, 'You’ve used or set aside all of this month’s hours.'],
  limit_reached: [429, 'Your plan has as many computers on as it allows. Put one to sleep first.'],
  rate_limited: [429, 'You’ve started a lot of computers today. Try again tomorrow.'],
  gone: [404, 'That computer no longer exists.']
}

function refuse(reason: StartRefusal): Response {
  return errorResponse(REFUSALS[reason][0], reason, REFUSALS[reason][1])
}

export async function handleComputers(
  request: Request,
  path: string,
  url: URL,
  account: Account,
  env: Env
): Promise<Response> {
  if (path === '/me' && request.method === 'GET') {
    return jsonResponse({ user: { id: account.id } })
  }
  if (path === '/sandboxes') {
    return request.method === 'POST'
      ? createComputer(request, account, env)
      : request.method === 'GET'
        ? listComputers(url, account, env)
        : errorResponse(405, 'not_allowed', 'Not allowed.')
  }
  const match = /^\/sandboxes\/([\w-]{1,80})(?:\/([a-z]+(?:\/[a-z-]+)?))?$/.exec(path)
  const computer = match ? await ledgerOf(env).owned(account.id, match[1]) : null
  if (!match || !computer) {
    return refuse('gone')
  }
  const id = match[1]
  switch (`${request.method} ${match[2] ?? ''}`.trim()) {
    case 'GET':
      return showComputer(await callBoat(env, `/sandboxes/${id}`))
    case 'PATCH':
      return turnOn(request, account, env, id, 'PATCH', '')
    case 'POST resume':
      return turnOn(request, account, env, id, 'POST', '/resume')
    case 'POST stop':
      return afterBoat(callBoat(env, `/sandboxes/${id}/stop`, 'POST', { exact: true }), () =>
        ledgerOf(env).markOff(id)
      )
    case 'DELETE': {
      const response = await callBoat(env, `/sandboxes/${id}`, 'DELETE', undefined, {
        'x-ascii-confirm-delete': id
      })
      if (response.ok || response.status === 404) {
        await ledgerOf(env).remove(id)
      }
      return relay(response)
    }
    case 'POST sshkey':
    case 'POST commands':
    case 'POST files/upload-url':
      // Using a computer can wake it on Boat's side, which would run it on nobody's hours.
      return computer.isOn && computer.stopsAt > Date.now()
        ? relay(
            await callBoat(env, `/sandboxes/${id}/${match[2]}`, 'POST', await readJsonBody(request))
          )
        : errorResponse(409, 'asleep', 'This computer is asleep. Wake it first.')
    default:
      return errorResponse(405, 'not_allowed', 'Not allowed.')
  }
}

async function createComputer(request: Request, account: Account, env: Env): Promise<Response> {
  const body = await readJsonBody(request)
  const requestKey = request.headers.get('idempotency-key') ?? ''
  const size = sizeOf(body.type, env.SIZES)
  if (!/^[\w-]{8,80}$/.test(requestKey)) {
    return errorResponse(400, 'invalid_request', 'Missing idempotency key.')
  }
  if (!size) {
    return errorResponse(400, 'machine_class_plan_required', 'That size isn’t offered yet.')
  }
  const ledger = ledgerOf(env)
  const reserved = await ledger.reserveCreate(
    account.id,
    requestKey,
    size,
    readSeconds(body.ttlSeconds)
  )
  if (!reserved.ok) {
    return refuse(reserved.reason)
  }
  if (reserved.boatId) {
    return showComputer(await callBoat(env, `/sandboxes/${reserved.boatId}`))
  }
  const asked = readRecord(body.labels)
  const labels = Object.fromEntries(
    APP_LABELS.map((key) => [key, readString(asked, key)]).filter(([, value]) => value)
  )
  const response = await callBoat(
    env,
    '/sandboxes',
    'POST',
    {
      type: size,
      ttlSeconds: reserved.ttlSeconds,
      labels: { ...labels, [REQUEST_LABEL]: requestKey, [OWNER_LABEL]: account.id },
      ...(readString(body, 'name') ? { name: readString(body, 'name').slice(0, 60) } : {})
    },
    { 'idempotency-key': `${account.id}-${requestKey}` }
  )
  const id = readString(readRecord((await readJsonBody(response.clone())).sandbox), 'id')
  if (id) {
    await ledger.attach(account.id, requestKey, id)
  } else if (response.status >= 400 && response.status < 500) {
    await ledger.release(account.id, requestKey)
  }
  return showComputer(response)
}

async function turnOn(
  request: Request,
  account: Account,
  env: Env,
  id: string,
  method: 'PATCH' | 'POST',
  action: string
): Promise<Response> {
  const { ttlSeconds } = await readJsonBody(request)
  const ledger = ledgerOf(env)
  if (method === 'PATCH' && !(await ledger.owned(account.id, id))?.isOn) {
    return errorResponse(409, 'asleep', 'This computer is asleep. Wake it first.')
  }
  const reserved: StartResult = await ledger.reserveOn(account.id, id, readSeconds(ttlSeconds))
  if (!reserved.ok) {
    return refuse(reserved.reason)
  }
  const response = await callBoat(env, `/sandboxes/${id}${action}`, method, {
    ttlSeconds: reserved.ttlSeconds
  })
  if (action && response.status >= 400 && response.status < 500) {
    await ledger.markOff(id)
  }
  return relay(response)
}

async function listComputers(url: URL, account: Account, env: Env): Promise<Response> {
  const query = new URLSearchParams({
    label: `${OWNER_LABEL}=${account.id}`,
    limit: '200',
    include: 'awakeSince,dataExpiresAt'
  })
  const cursor = url.searchParams.get('cursor')
  if (cursor) {
    query.set('cursor', cursor)
  }
  const response = await callBoat(env, `/sandboxes?${query}`)
  if (!response.ok) {
    return relay(response)
  }
  const body = await readJsonBody(response)
  const [key, value] = (url.searchParams.get('label') ?? '').split('=')
  const mine = readList(body.sandboxes).filter((sandbox) => {
    const labels = readRecord(sandbox.labels)
    // Boat's filter is a convenience; this check is what keeps accounts apart.
    return labels[OWNER_LABEL] === account.id && (!key || labels[key] === value)
  })
  return jsonResponse({
    sandboxes: mine.map(shown),
    pageInfo: { nextCursor: readString(readRecord(body.pageInfo), 'nextCursor') || null }
  })
}

/** Runs every five minutes: settles hours and stops whatever should no longer be on. */
export async function reconcileComputers(env: Env): Promise<void> {
  if (!env.BOAT_API_KEY) {
    return
  }
  const seen: { id: string; userId: string; requestKey: string; isOn: boolean }[] = []
  const seenAt = Date.now()
  let cursor = ''
  do {
    const query = new URLSearchParams({ limit: '200', ...(cursor ? { cursor } : {}) })
    const response = await callBoat(env, `/sandboxes?${query}`)
    if (!response.ok) {
      throw new Error(`Boat list failed with ${response.status}`)
    }
    const body = await readJsonBody(response)
    for (const sandbox of readList(body.sandboxes)) {
      const labels = readRecord(sandbox.labels)
      const userId = readString(labels, OWNER_LABEL)
      if (userId) {
        seen.push({
          id: readString(sandbox, 'id'),
          userId,
          requestKey: readString(labels, REQUEST_LABEL),
          isOn: !OFF_STATES.has(readString(sandbox, 'state'))
        })
      }
    }
    cursor = readString(readRecord(body.pageInfo), 'nextCursor')
  } while (cursor)
  const toStop = await ledgerOf(env).reconcile(seen, seenAt)
  await Promise.allSettled(
    toStop.map((id) => callBoat(env, `/sandboxes/${id}/stop`, 'POST', { exact: true }))
  )
}

function callBoat(
  env: Env,
  path: string,
  method = 'GET',
  body?: unknown,
  headers: Record<string, string> = {}
): Promise<Response> {
  if (!env.BOAT_API_KEY) {
    return Promise.resolve(errorResponse(503, 'not_open', 'Ceruden Cloud isn’t open yet.'))
  }
  return fetch(`${env.BOAT_API_BASE}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${env.BOAT_API_KEY}`,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...headers
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  })
}

async function afterBoat(call: Promise<Response>, onSuccess: () => unknown): Promise<Response> {
  const response = await call
  if (response.ok) {
    await onSuccess()
  }
  return relay(response)
}

/** Our own account's problems with Boat are never the customer's to fix. */
async function relay(response: Response): Promise<Response> {
  if ([401, 402, 403].includes(response.status)) {
    return errorResponse(503, 'unavailable', 'Ceruden Cloud can’t do that right now.')
  }
  const headers = new Headers({
    'content-type': response.headers.get('content-type') ?? 'application/json',
    'cache-control': 'no-store'
  })
  const retryAfter = response.headers.get('retry-after')
  if (retryAfter) {
    headers.set('retry-after', retryAfter)
  }
  return new Response(response.status === 204 ? null : response.body, {
    status: response.status,
    headers
  })
}

async function showComputer(response: Response): Promise<Response> {
  return response.ok
    ? jsonResponse({ sandbox: shown(readRecord((await readJsonBody(response)).sandbox)) })
    : relay(response)
}

/** Leaves out what we pay Boat, and the label that names the owner. */
function shown(sandbox: Record<string, unknown>): Record<string, unknown> {
  const { [OWNER_LABEL]: _owner, ...labels } = readRecord(sandbox.labels)
  return { ...Object.fromEntries(SHOWN_FIELDS.map((key) => [key, sandbox[key] ?? null])), labels }
}

function readList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(readRecord) : []
}

function readSeconds(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}
