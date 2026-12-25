// What the ledger's rows mean, and the tokens it hands out.
import { isPlanId, type PlanId, type Size } from './plans'

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, github_id TEXT UNIQUE NOT NULL, handle TEXT NOT NULL,
  customer_id TEXT, subscription_id TEXT, plan TEXT, period_start INTEGER NOT NULL DEFAULT 0,
  period_end INTEGER NOT NULL DEFAULT 0, used_seconds REAL NOT NULL DEFAULT 0,
  extra_seconds REAL NOT NULL DEFAULT 0,
  starts_day INTEGER NOT NULL DEFAULT 0, starts INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY, desktop_state TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS checkouts (
  link_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, desktop_state TEXT NOT NULL,
  expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS extra_hours (
  payment_id TEXT PRIMARY KEY, user_id TEXT NOT NULL, seconds REAL NOT NULL, paid_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS computers (
  user_id TEXT NOT NULL, request_key TEXT NOT NULL, boat_id TEXT UNIQUE, size TEXT NOT NULL,
  is_on INTEGER NOT NULL, metered_at INTEGER NOT NULL, stops_at INTEGER NOT NULL, changed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, request_key));`

export type Account = {
  id: string
  handle: string
  customerId: string | null
  subscriptionId: string | null
  /** Null without a paid period that covers now. */
  plan: PlanId | null
  periodEnd: number
  usedSeconds: number
  /** Bought on top of the plan; `usedSeconds` runs into these once the plan's are gone. */
  extraSeconds: number
}

export type Computer = {
  userId: string
  requestKey: string
  boatId: string | null
  size: Size
  isOn: boolean
  meteredAt: number
  stopsAt: number
  changedAt: number
}

export type Row = Record<string, SqlStorageValue>

export function toAccount(row: Row): Account {
  const periodEnd = Number(row.period_end)
  return {
    id: String(row.id),
    handle: String(row.handle),
    customerId: row.customer_id === null ? null : String(row.customer_id),
    subscriptionId: row.subscription_id === null ? null : String(row.subscription_id),
    plan: isPlanId(row.plan) && periodEnd > Date.now() ? row.plan : null,
    periodEnd,
    usedSeconds: Number(row.used_seconds),
    extraSeconds: Number(row.extra_seconds)
  }
}

export function toComputer(row: Row): Computer {
  return {
    userId: String(row.user_id),
    requestKey: String(row.request_key),
    boatId: row.boat_id === null ? null : String(row.boat_id),
    size: row.size === 'small' || row.size === 'large' ? row.size : 'default',
    isOn: Number(row.is_on) === 1,
    meteredAt: Number(row.metered_at),
    stopsAt: Number(row.stops_at),
    changedAt: Number(row.changed_at)
  }
}

export function randomToken(byteLength: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(byteLength)))
}

export async function hashToken(token: string): Promise<string> {
  return toHex(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
  )
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
