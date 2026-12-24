export type ManagedPlan = 'free' | 'pro' | 'team'

export type UserRecord = {
  id: string
  githubId: string
  handle: string
  email: string | null
  avatarUrl: string | null
  plan: ManagedPlan
  balanceCents: number
  stripeCustomerId: string | null
  createdAt: number
}

export type ManagedSandboxRecord = {
  id: string
  userId: string
  name: string
  size: string
  hourlyRateCents: number
  state: 'on' | 'asleep'
  labels: Record<string, string>
  awakeSince: string | null
  sleepsAt: string | null
  lastMeteredAt: number
  monthCents: number
  previewPort: number
}

export const SIZE_HOURLY_CENTS: Record<string, number> = {
  small: 6,
  default: 10,
  large: 20,
  xlarge: 40
}

export const SCHEMA_SQL = [
  "CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, github_id TEXT UNIQUE NOT NULL, handle TEXT NOT NULL, email TEXT, avatar_url TEXT, plan TEXT NOT NULL DEFAULT 'free', balance_cents INTEGER NOT NULL DEFAULT 0, stripe_customer_id TEXT, created_at INTEGER NOT NULL);",
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at INTEGER NOT NULL);',
  'CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, desktop_state TEXT NOT NULL, redirect_uri TEXT NOT NULL, expires_at INTEGER NOT NULL);',
  'CREATE TABLE IF NOT EXISTS sandboxes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, name TEXT NOT NULL, size TEXT NOT NULL, hourly_rate_cents INTEGER NOT NULL, state TEXT NOT NULL, labels_json TEXT NOT NULL, awake_since TEXT, sleeps_at TEXT, last_metered_at INTEGER NOT NULL, month_cents INTEGER NOT NULL DEFAULT 0, preview_port INTEGER NOT NULL DEFAULT 3000);',
  'CREATE TABLE IF NOT EXISTS webhook_events (event_id TEXT PRIMARY KEY, processed_at INTEGER NOT NULL);'
].join('\n')

export function hourlyRateCentsForSize(size: string): number {
  return SIZE_HOURLY_CENTS[size] ?? SIZE_HOURLY_CENTS.default
}

export function computeElapsedCents(
  lastMeteredAt: number,
  nowMs: number,
  hourlyRateCents: number
): number {
  const elapsedMs = Math.max(0, nowMs - lastMeteredAt)
  if (elapsedMs < 15_000) {
    return 0
  }
  return Math.max(1, Math.round((elapsedMs / 3_600_000) * hourlyRateCents))
}

export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function mapSandbox(row: Record<string, unknown>): ManagedSandboxRecord {
  const parsedLabels: unknown = JSON.parse(String(row.labels_json ?? '{}'))
  const labels: Record<string, string> = {}
  if (typeof parsedLabels === 'object' && parsedLabels !== null) {
    for (const [k, v] of Object.entries(parsedLabels)) {
      if (typeof v === 'string') {
        labels[k] = v
      }
    }
  }
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    size: String(row.size),
    hourlyRateCents: Number(row.hourly_rate_cents ?? 10),
    state: String(row.state) === 'asleep' ? 'asleep' : 'on',
    labels,
    awakeSince: typeof row.awake_since === 'string' ? row.awake_since : null,
    sleepsAt: typeof row.sleeps_at === 'string' ? row.sleeps_at : null,
    lastMeteredAt: Number(row.last_metered_at ?? Date.now()),
    monthCents: Number(row.month_cents ?? 0),
    previewPort: Number(row.preview_port ?? 3000)
  }
}
