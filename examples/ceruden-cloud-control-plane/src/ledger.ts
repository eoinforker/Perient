import { DurableObject } from 'cloudflare:workers'
import {
  computeElapsedCents,
  mapSandbox,
  randomHex,
  SCHEMA_SQL,
  type ManagedPlan,
  type ManagedSandboxRecord,
  type UserRecord
} from './ledger-types'

export {
  computeElapsedCents,
  hourlyRateCentsForSize,
  type ManagedPlan,
  type ManagedSandboxRecord,
  type UserRecord
} from './ledger-types'

/** SQLite Durable Object storing Ceruden Cloud accounts, sessions, credits, and metered sandboxes. */
export class CloudLedger extends DurableObject {
  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env)
    ctx.storage.sql.exec(SCHEMA_SQL)
  }

  createOAuthState(desktopState: string, redirectUri: string): string {
    const state = randomHex(24)
    this.ctx.storage.sql.exec(
      'INSERT INTO oauth_states (state, desktop_state, redirect_uri, expires_at) VALUES (?, ?, ?, ?)',
      state,
      desktopState,
      redirectUri,
      Date.now() + 10 * 60_000
    )
    return state
  }

  consumeOAuthState(state: string): { desktopState: string; redirectUri: string } | null {
    const row = this.ctx.storage.sql
      .exec(
        'SELECT desktop_state, redirect_uri, expires_at FROM oauth_states WHERE state = ?',
        state
      )
      .toArray()[0]
    this.ctx.storage.sql.exec('DELETE FROM oauth_states WHERE state = ?', state)
    if (!row || Number(row.expires_at ?? 0) < Date.now()) {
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
      .exec('SELECT id FROM users WHERE github_id = ?', input.githubId)
      .toArray()[0]
    const now = Date.now()
    const userId = existing ? String(existing.id) : `usr_${randomHex(12)}`
    if (existing) {
      this.ctx.storage.sql.exec(
        'UPDATE users SET handle = ?, email = ?, avatar_url = ? WHERE id = ?',
        input.handle,
        input.email,
        input.avatarUrl,
        userId
      )
    } else {
      this.ctx.storage.sql.exec(
        "INSERT INTO users (id, github_id, handle, email, avatar_url, plan, balance_cents, created_at) VALUES (?, ?, ?, ?, ?, 'free', ?, ?)",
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
    return row ? this.getUserById(String(row.user_id)) : null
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
    if (!this.markWebhookProcessed(input.eventId)) {
      return false
    }
    this.ctx.storage.sql.exec(
      'UPDATE users SET balance_cents = balance_cents + ?, stripe_customer_id = COALESCE(?, stripe_customer_id), plan = COALESCE(?, plan) WHERE id = ?',
      input.creditsCents,
      input.stripeCustomerId,
      input.plan ?? null,
      input.userId
    )
    return true
  }

  applyStripeCustomerUpdate(input: {
    eventId: string
    stripeCustomerId: string
    creditsCents: number
    plan?: ManagedPlan
  }): boolean {
    if (!this.markWebhookProcessed(input.eventId)) {
      return false
    }
    this.ctx.storage.sql.exec(
      'UPDATE users SET balance_cents = balance_cents + ?, plan = COALESCE(?, plan) WHERE stripe_customer_id = ?',
      input.creditsCents,
      input.plan ?? null,
      input.stripeCustomerId
    )
    return true
  }

  listSandboxes(userId: string): ManagedSandboxRecord[] {
    return this.ctx.storage.sql
      .exec('SELECT * FROM sandboxes WHERE user_id = ? ORDER BY last_metered_at DESC', userId)
      .toArray()
      .map(mapSandbox)
  }

  getSandbox(id: string): ManagedSandboxRecord | null {
    const row = this.ctx.storage.sql.exec('SELECT * FROM sandboxes WHERE id = ?', id).toArray()[0]
    return row ? mapSandbox(row) : null
  }

  upsertSandbox(record: ManagedSandboxRecord): void {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO sandboxes (id, user_id, name, size, hourly_rate_cents, state, labels_json, awake_since, sleeps_at, last_metered_at, month_cents, preview_port) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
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

  settleSandboxUsage(
    sandboxId: string,
    nextState: 'on' | 'asleep' | 'deleted',
    now = Date.now()
  ): number {
    const sandbox = this.getSandbox(sandboxId)
    if (!sandbox) {
      return 0
    }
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
        'UPDATE sandboxes SET state = ?, awake_since = ?, sleeps_at = ?, last_metered_at = ?, month_cents = month_cents + ? WHERE id = ?',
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

  /** Periodic Cron metering: charges active sandboxes and returns IDs that hit sleepsAt or $0 balance. */
  meterActiveSandboxes(now = Date.now()): { metered: number; toSleep: string[] } {
    const active = this.ctx.storage.sql
      .exec("SELECT * FROM sandboxes WHERE state = 'on'")
      .toArray()
      .map(mapSandbox)
    const toSleep: string[] = []
    for (const box of active) {
      this.settleSandboxUsage(box.id, 'on', now)
      const owner = this.getUserById(box.userId)
      const expired = box.sleepsAt !== null && Date.parse(box.sleepsAt) <= now
      if (expired || !owner || owner.balanceCents <= 0) {
        this.settleSandboxUsage(box.id, 'asleep', now)
        toSleep.push(box.id)
      }
    }
    return { metered: active.length, toSleep }
  }

  private markWebhookProcessed(eventId: string): boolean {
    const seen = this.ctx.storage.sql
      .exec('SELECT event_id FROM webhook_events WHERE event_id = ?', eventId)
      .toArray()
    if (seen.length > 0) {
      return false
    }
    this.ctx.storage.sql.exec(
      'INSERT INTO webhook_events (event_id, processed_at) VALUES (?, ?)',
      eventId,
      Date.now()
    )
    return true
  }
}
