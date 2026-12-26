// Ceruden Cloud: signs people in, sells hours, and stands between the app and the computers at Boat.
import { authenticate, bearerToken, finishGitHubSignIn, startGitHubSignIn } from './auth'
import { buyExtraHours, createPortal, handlePlans, handleStripeEvent } from './billing'
import { handleComputers } from './computers'
import { ledgerOf, maySubscribe, type Env } from './env'
import { errorResponse, jsonResponse } from './http'
import { CloudLedger } from './ledger'
import type { Account } from './ledger-rows'
import { renderBillingClosedPage } from './pages'
import { PLANS } from './plans'
import { keepUp } from './upkeep'

export { CloudLedger }

export default {
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await keepUp(env)
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env)
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'Unknown failure')
      return errorResponse(502, 'unavailable', 'Ceruden Cloud couldn’t finish that. Try again.')
    }
  }
} satisfies ExportedHandler<Env>

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  switch (`${request.method} ${url.pathname}`) {
    case 'GET /v1/health':
      return jsonResponse({ ok: true, service: 'ceruden-cloud' })
    case 'GET /billing/closed':
      return renderBillingClosedPage()
    case 'GET /auth/github':
      return startGitHubSignIn(url, env)
    case 'GET /auth/github/callback':
      return finishGitHubSignIn(url, env)
    case 'POST /v1/billing/webhook':
      return handleStripeEvent(request, env)
  }
  if (request.method === 'GET' && url.pathname.startsWith('/plans/')) {
    return handlePlans(url, env)
  }
  const account = await authenticate(request, env)
  if (!account) {
    return errorResponse(401, 'signed_out', 'Sign in to Ceruden Cloud first.')
  }
  if (url.pathname.startsWith('/v1/boat/')) {
    return handleComputers(request, url.pathname.slice('/v1/boat'.length), url, account, env)
  }
  switch (`${request.method} ${url.pathname}`) {
    case 'GET /v1/me':
      return showAccount(account, env)
    case 'DELETE /v1/session':
      await ledgerOf(env).signOut(bearerToken(request))
      return jsonResponse({ ok: true })
    case 'POST /v1/billing/extra-hours':
      return buyExtraHours(account, env)
    case 'POST /v1/billing/portal':
      return createPortal(account, env)
    default:
      return errorResponse(404, 'not_found', 'Not found.')
  }
}

async function showAccount(account: Account, env: Env): Promise<Response> {
  const { usedSeconds, extraSeconds, on } = await ledgerOf(env).usage(account.id)
  const plan = account.plan ? PLANS[account.plan] : null
  return jsonResponse({
    userId: account.id,
    handle: account.handle,
    plan: account.plan,
    usedHours: usedSeconds / 3600,
    includedHours: plan ? plan.includedSeconds / 3600 : 0,
    extraHours: extraSeconds / 3600,
    canBuyHours: Boolean(plan && env.STRIPE_PRICE_EXTRA_HOURS),
    renewsAt: account.plan ? account.periodEnd : null,
    on,
    maxOn: plan?.maxOn ?? 0,
    canSubscribe: await maySubscribe(env, account)
  })
}
