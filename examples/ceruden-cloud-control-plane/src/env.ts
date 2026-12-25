import type { CloudLedger } from './ledger'
import type { Account } from './ledger-rows'

export type Env = {
  LEDGER: DurableObjectNamespace<CloudLedger>
  APP_BASE_URL: string
  BOAT_API_BASE: string
  /** Sizes on our Boat plan, comma separated; `large` needs their $100 plan. */
  SIZES: string
  /** GitHub names that may subscribe, comma separated, or `*` for everyone. */
  MAY_SUBSCRIBE: string
  STRIPE_PRICE_CLOUD?: string
  STRIPE_PRICE_PRO?: string
  BOAT_API_KEY?: string
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
  STRIPE_SECRET_KEY?: string
  STRIPE_WEBHOOK_SECRET?: string
}

export function ledgerOf(env: Env): DurableObjectStub<CloudLedger> {
  return env.LEDGER.get(env.LEDGER.idFromName('accounts'))
}

export function maySubscribe(env: Env, account: Account): boolean {
  const names = env.MAY_SUBSCRIBE.toLowerCase().split(',')
  return names.includes('*') || names.includes(account.handle.toLowerCase())
}
