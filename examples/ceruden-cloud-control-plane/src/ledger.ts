import { DurableObject } from 'cloudflare:workers'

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

const SIZE_HOURLY_CENTS: Record<string, number> = {
  small: 6,
  default: 10,
  large: 20,
  xlarge: 40
}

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

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * SQLite-backed Durable Object storing Ceruden Cloud accounts, session tokens,
 * prepaid Stripe credit balances, and per-user sandbox metering.
 */
export class CloudLedger extends DurableObject {
  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env)
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        github_id TEXT UNIQUE NOT NULL,
        handle TEXT NOT NULL,
        email TEXT,
        avatar_url TEXT,
        plan TEXT NOT NULL DEFAULT 'free',
        balance_cents INTEGER NOT NULL DEFAULT 0,
        stripe_customer_id TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS oauth_states (
        state TEXT PRIMARY KEY,
        desktop_state TEXT NOT NULL,
        redirect_uri TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sandboxes (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        size TEXT NOT NULL,
        hourly_rate_cents INTEGER NOT NULL,
        state TEXT NOT NULL,
        labels_json TEXT NOT NULL,
        awake_since TEXT,
        sleeps_at TEXT,
        last_metered_at INTEGER NOT NULL,
        month_cents INTEGER NOT NULL DEFAULT 0,
        preview_port INTEGER NOT NULL DEFAULT 3000
      );
      CREATE TABLE IF NOT EXISTS webhook_events (
        event_id TEXT PRIMARY KEY,
        processed_at INTEGER NOT NULL
      );
    `)
  }

  createOAuthState(desktopState: string, redirectUri: string): string {
    const state = randomHex(24)
    const expiresAt = Date.now() + 10 * 60_000
    this.ctx.storage.sql.exec(
      'INSERT INTO oauth_states (state, desktop_state, redirect_uri, expires_at) VALUES (?, ?, ?, ?)',
      state,
      desktopState,
      redirectUri,
      expiresAt
    )
    return state
  }

  consumeOAuthState(state: string): { desktopState: string; redirectUri: string } | null {
    const rows = this.ctx.storage.sql
      .exec(
        'SELECT desktop_state, redirect_uri, expires_at FROM oauth_states WHERE state = ?',
        state
      )
      .toArray()
    this.ctx.storage.sql.exec('DELETE FROM oauth_states WHERE state = ?', state)
    const row = rows[0]
    if (!row) {
      return null
    }
    const expiresAt = Number(row.expires_at ?? 0)
    if (expiresAt < Date.now()) {
      return null
    }
    return {
      desktopState: String(row.desktop_state ?? ''),
      redirectUri: String(row.redirect_uri ?? '')
    }
  }

  upsertGitHubUser(input: {
    githubId: string
    handle: string
    email: string | null
    avatarUrl: string | null
    starterCreditsCents: number
  }): { user: UserRecord; sessionToken: string } {
    const existing = this.ctx.storage.sql
      .exec('SELECT * FROM users WHERE github_id = ?', input.githubId)
      .toArray()[0]
    const now = Date.now()
    let userId: string
    if (existing) {
      userId = String(existing.id)
      this.ctx.storage.sql.exec(
        'UPDATE users SET handle = ?, email = ?, avatar_url = ? WHERE id = ?',
        input.handle,
        input.email,
        input.avatarUrl,
        userId
      )
    } else {
      userId = `usr_${randomHex(12)}`
      this.ctx.storage.sql.exec(
        `INSERT INTO users (id, github_id, handle, email, avatar_url, plan, balance_cents, created_at)
         VALUES (?, ?, ?, ?, ?, 'free', ?, ?)`,
        userId,
        input.githubId,
        input.handle,
        input.email,
        input.avatarUrl,
        input.starterCreditsCents,
        now
      )
    }
    const sessionToken = `cer_${randomHex(28)}`
    this.ctx.storage.sql.exec(
      'INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)',
      sessionToken,
      userId,
      now
    )
    const user = this.getUserById(userId)
    if (!user) {
      throw new Error('Failed to load created user.')
    }
    return { user, sessionToken }
  }

  getUserBySession(token: string): UserRecord | null {
    const row = this.ctx.storage.sql
      .exec('SELECT user_id FROM sessions WHERE token = ?', token)
      .toArray()[0]
    if (!row) {
      return null
    }
    return this.getUserById(String(row.user_id))
  }

  getUserById(userId: string): UserRecord | null {
    const row = this.ctx.storage.sql.exec('SELECT * FROM users WHERE id = ?', userId).toArray()[0]
    if (!row) {
      return null
    }
    const planRaw = String(row.plan ?? 'free')
    const plan: ManagedPlan = planRaw === 'pro' || planRaw === 'team' ? planRaw : 'free'
    return {
      id: String(row.id),
      githubId: String(row.github_id),
      handle: String(row.handle),
      email: typeof row.email === 'string' ? row.email : null,
      avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : null,
      plan,
      balanceCents: Number(row.balance_cents ?? 0),
      stripeCustomerId: typeof row.stripe_customer_id === 'string' ? row.stripe_customer_id : null,
      createdAt: Number(row.created_at ?? 0)
    }
  }

  applyStripeCredit(input: {
    eventId: string
    userId: string
    creditsCents: number
    stripeCustomerId: string | null
    plan?: ManagedPlan
  }): boolean {
    const seen = this.ctx.storage.sql
      .exec('SELECT event_id FROM webhook_events WHERE event_id = ?', input.eventId)
      .toArray()
    if (seen.length > 0) {
      return false
    }
    this.ctx.storage.sql.exec(
      'INSERT INTO webhook_events (event_id, processed_at) VALUES (?, ?)',
      input.eventId,
      Date.now()
    )
    this.ctx.storage.sql.exec(
      `UPDATE users
       SET balance_cents = balance_cents + ?,
           stripe_customer_id = COALESCE(?, stripe_customer_id),
           plan = COALESCE(?, plan)
       WHERE id = ?`,
      input.creditsCents,
      input.stripeCustomerId,
      input.plan ?? null,
      input.userId
    )
    return true
  }

  listSandboxes(userId: string): ManagedSandboxRecord[] {
    const rows = this.ctx.storage.sql
      .exec('SELECT * FROM sandboxes WHERE user_id = ? ORDER BY last_metered_at DESC', userId)
      .toArray()
    return rows.map((row) => this.mapSandbox(row))
  }

  getSandbox(id: string): ManagedSandboxRecord | null {
    const row = this.ctx.storage.sql.exec('SELECT * FROM sandboxes WHERE id = ?', id).toArray()[0]
    return row ? this.mapSandbox(row) : null
  }

  upsertSandbox(record: ManagedSandboxRecord): void {
    this.ctx.storage.sql.exec(
      `INSERT OR REPLACE INTO sandboxes
       (id, user_id, name, size, hourly_rate_cents, state, labels_json, awake_since, sleeps_at, last_metered_at, month_cents, preview_port)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      record.id,
      record.userId,
      record.name,
      record.size,
      record.hourlyRateCents,
      record.state,
      JSON.stringify(record.labels),
      record.awakeSince,
      record.sleepsAt,
      record.lastMeteredAt,
      record.monthCents,
      record.previewPort
    )
  }

  settleSandboxUsage(sandboxId: string, nextState: 'on' | 'asleep' | 'deleted'): number {
    const sandbox = this.getSandbox(sandboxId)
    if (!sandbox) {
      return 0
    }
    const now = Date.now()
    const charged =
      sandbox.state === 'on'
        ? computeElapsedCents(sandbox.lastMeteredAt, now, sandbox.hourlyRateCents)
        : 0
    if (charged > 0) {
      this.ctx.storage.sql.exec(
        'UPDATE users SET balance_cents = MAX(0, balance_cents - ?) WHERE id = ?',
        charged,
        sandbox.userId
      )
    }
    if (nextState === 'deleted') {
      this.ctx.storage.sql.exec('DELETE FROM sandboxes WHERE id = ?', sandboxId)
    } else {
      this.ctx.storage.sql.exec(
        `UPDATE sandboxes
         SET state = ?,
             awake_since = ?,
             sleeps_at = ?,
             last_metered_at = ?,
             month_cents = month_cents + ?
         WHERE id = ?`,
        nextState,
        nextState === 'on' ? (sandbox.awakeSince ?? new Date(now).toISOString()) : null,
        nextState === 'on' ? sandbox.sleepsAt : null,
        now,
        charged,
        sandboxId
      )
    }
    return charged
  }

  private mapSandbox(row: Record<string, unknown>): ManagedSandboxRecord {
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
}
