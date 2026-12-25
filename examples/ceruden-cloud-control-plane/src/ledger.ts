import { DurableObject } from 'cloudflare:workers'
import {
  hashToken,
  randomToken,
  SCHEMA_SQL,
  toAccount,
  toComputer,
  type Account,
  type Computer
} from './ledger-rows'
import {
  allowedOnSeconds,
  MAX_STARTS_PER_DAY,
  PLANS,
  secondsUsed,
  type PlanId,
  type Size
} from './plans'

const SESSION_MS = 90 * 24 * 3600_000
const DAY_MS = 24 * 3600_000
/** How long Boat may take to show a change we just asked for. */
const SETTLING_MS = 2 * 60_000

export type StartRefusal = 'no_plan' | 'out_of_hours' | 'limit_reached' | 'rate_limited' | 'gone'
export type StartResult = { ok: true; ttlSeconds: number } | { ok: false; reason: StartRefusal }

/** Accounts, sessions and hours. One Durable Object, so every check and write happens in order. */
export class CloudLedger extends DurableObject {
  constructor(ctx: DurableObjectState, env: Record<string, unknown>) {
    super(ctx, env)
    ctx.storage.sql.exec(SCHEMA_SQL)
  }

  createOAuthState(desktopState: string): string {
    const now = Date.now()
    const state = randomToken(24)
    this.sql('DELETE FROM oauth_states WHERE expires_at < ?', now)
    this.sql('INSERT INTO oauth_states VALUES (?, ?, ?)', state, desktopState, now + 10 * 60_000)
    return state
  }

  consumeOAuthState(state: string): string | null {
    const [row] = this.sql('DELETE FROM oauth_states WHERE state = ? RETURNING *', state)
    return row && Number(row.expires_at) >= Date.now() ? String(row.desktop_state) : null
  }

  async signIn(githubId: string, handle: string): Promise<string> {
    const now = Date.now()
    const token = `cer_${randomToken(28)}`
    const tokenHash = await hashToken(token)
    const [user] = this.sql(
      `INSERT INTO users (id, github_id, handle, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (github_id) DO UPDATE SET handle = excluded.handle RETURNING id`,
      `usr_${randomToken(12)}`,
      githubId,
      handle,
      now
    )
    this.sql('DELETE FROM sessions WHERE expires_at < ?', now)
    this.sql('INSERT INTO sessions VALUES (?, ?, ?)', tokenHash, String(user.id), now + SESSION_MS)
    return token
  }

  async accountForToken(token: string): Promise<Account | null> {
    const [row] = this.sql(
      `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE token_hash = ? AND expires_at > ?`,
      await hashToken(token),
      Date.now()
    )
    return row ? toAccount(row) : null
  }

  async signOut(token: string): Promise<void> {
    this.sql('DELETE FROM sessions WHERE token_hash = ?', await hashToken(token))
  }

  /** Mirrors what Stripe says now, so repeated or late events change nothing. */
  applySubscription(args: {
    userId: string
    subscriptionId: string
    customerId: string
    plan: PlanId | null
    periodStart: number
    periodEnd: number
  }): void {
    const current = this.account(args.userId)
    if (!current || (args.plan === null && current.subscriptionId !== args.subscriptionId)) {
      return
    }
    this.settleAll(args.userId, Date.now())
    this.sql(
      `UPDATE users SET customer_id = ?, subscription_id = ?, plan = ?,
       used_seconds = CASE WHEN period_start < ? THEN 0 ELSE used_seconds END,
       period_start = MAX(period_start, ?), period_end = ? WHERE id = ?`,
      args.customerId,
      args.subscriptionId,
      args.plan,
      args.periodStart,
      args.periodStart,
      args.periodEnd,
      args.userId
    )
  }

  usage(userId: string): { usedSeconds: number; on: number } {
    this.settleAll(userId, Date.now())
    const on = this.computers(userId).filter(({ isOn }) => isOn).length
    return { usedSeconds: this.account(userId)?.usedSeconds ?? 0, on }
  }

  owned(userId: string, boatId: string): Computer | null {
    const [row] = this.sql(
      'SELECT * FROM computers WHERE user_id = ? AND boat_id = ?',
      userId,
      boatId
    )
    return row ? toComputer(row) : null
  }

  /** Sets the hours aside before Boat is asked, so two starts at once can't spend the same ones. */
  reserveCreate(
    userId: string,
    requestKey: string,
    size: Size,
    requestedSeconds: number | null
  ): StartResult & { boatId?: string | null } {
    const now = Date.now()
    const [row] = this.sql(
      'SELECT * FROM computers WHERE user_id = ? AND request_key = ?',
      userId,
      requestKey
    )
    if (row) {
      // A retry must ask Boat for exactly the same thing, or it counts as a different request.
      const { boatId, meteredAt, stopsAt } = toComputer(row)
      return { ok: true, ttlSeconds: (stopsAt - meteredAt) / 1000, boatId }
    }
    const allowed = this.allow(userId, size, requestedSeconds, now)
    if (allowed.ok) {
      this.sql(
        'INSERT INTO computers VALUES (?, ?, NULL, ?, 1, ?, ?, ?)',
        userId,
        requestKey,
        size,
        now,
        now + allowed.ttlSeconds * 1000,
        now
      )
    }
    return allowed
  }

  attach(userId: string, requestKey: string, boatId: string): void {
    this.sql(
      'UPDATE computers SET boat_id = ? WHERE user_id = ? AND request_key = ?',
      boatId,
      userId,
      requestKey
    )
  }

  /** Boat never made the computer, so its hours come back. */
  release(userId: string, requestKey: string): void {
    this.sql(
      'DELETE FROM computers WHERE user_id = ? AND request_key = ? AND boat_id IS NULL',
      userId,
      requestKey
    )
  }

  /** For waking a computer, or changing how long one that is on may stay on. */
  reserveOn(userId: string, boatId: string, requestedSeconds: number | null): StartResult {
    const now = Date.now()
    this.settleAll(userId, now)
    const computer = this.owned(userId, boatId)
    if (!computer) {
      return { ok: false, reason: 'gone' }
    }
    // Lets go of its own reservation first; it is about to be replaced.
    this.sql('UPDATE computers SET is_on = 0 WHERE boat_id = ?', boatId)
    const allowed = this.allow(userId, computer.size, requestedSeconds, now, !computer.isOn)
    if (allowed.ok) {
      this.setOn(boatId, now, now + allowed.ttlSeconds * 1000)
    } else if (computer.isOn) {
      this.setOn(boatId, computer.meteredAt, computer.stopsAt)
    }
    return allowed
  }

  markOff(boatId: string): void {
    const [row] = this.sql('SELECT * FROM computers WHERE boat_id = ?', boatId)
    if (row) {
      this.settle(toComputer(row), Date.now())
      this.sql(
        'UPDATE computers SET is_on = 0, changed_at = ? WHERE boat_id = ?',
        Date.now(),
        boatId
      )
    }
  }

  remove(boatId: string): void {
    this.markOff(boatId)
    this.sql('DELETE FROM computers WHERE boat_id = ?', boatId)
  }

  /** Brings the books in line with Boat, and returns the computers that must be stopped. */
  reconcile(
    seen: { id: string; userId: string; requestKey: string; isOn: boolean }[],
    seenAt: number
  ): string[] {
    const now = Date.now()
    const toStop: string[] = []
    for (const box of seen) {
      const [row] = this.sql(
        'SELECT * FROM computers WHERE user_id = ? AND request_key = ?',
        box.userId,
        box.requestKey
      )
      const computer = row ? toComputer(row) : null
      if (computer && !computer.boatId) {
        this.attach(box.userId, box.requestKey, box.id)
      }
      // Someone woke or stopped it while Boat was being asked, so this answer is already old.
      if (computer && computer.changedAt > seenAt - SETTLING_MS) {
        continue
      }
      const mayRun =
        computer?.isOn && computer.stopsAt > now && this.account(box.userId)?.plan !== null
      if (!mayRun || !box.isOn) {
        this.markOff(box.id)
      }
      if (!mayRun && box.isOn) {
        toStop.push(box.id)
      }
    }
    this.sql('DELETE FROM computers WHERE boat_id IS NULL AND metered_at < ?', seenAt - 30 * 60_000)
    return toStop
  }

  private allow(
    userId: string,
    size: Size,
    requestedSeconds: number | null,
    now: number,
    countsAsStart = true
  ): StartResult {
    this.settleAll(userId, now)
    const account = this.account(userId)
    if (!account?.plan) {
      return { ok: false, reason: 'no_plan' }
    }
    const plan = PLANS[account.plan]
    const on = this.computers(userId).filter(({ isOn, stopsAt }) => isOn && stopsAt > now)
    if (on.length >= plan.maxOn) {
      return { ok: false, reason: 'limit_reached' }
    }
    const reservedSeconds = on.reduce(
      (sum, box) => sum + secondsUsed({ ...box, meteredAt: now, now: box.stopsAt }),
      0
    )
    const ttlSeconds = allowedOnSeconds({
      size,
      requestedSeconds,
      includedSeconds: plan.includedSeconds,
      usedSeconds: account.usedSeconds,
      reservedSeconds
    })
    if (ttlSeconds === null) {
      return { ok: false, reason: 'out_of_hours' }
    }
    if (countsAsStart && !this.countStart(userId, Math.floor(now / DAY_MS))) {
      return { ok: false, reason: 'rate_limited' }
    }
    return { ok: true, ttlSeconds }
  }

  private countStart(userId: string, day: number): boolean {
    const [row] = this.sql(
      `UPDATE users SET starts = CASE WHEN starts_day = ? THEN starts + 1 ELSE 1 END, starts_day = ?
       WHERE id = ? RETURNING starts`,
      day,
      day,
      userId
    )
    return Number(row?.starts) <= MAX_STARTS_PER_DAY
  }

  private settleAll(userId: string, now: number): void {
    for (const computer of this.computers(userId)) {
      this.settle(computer, now)
    }
  }

  private settle(computer: Computer, now: number): void {
    // Without a Boat id there is no machine yet, so nothing has been used.
    if (!computer.isOn || !computer.boatId) {
      return
    }
    this.sql(
      'UPDATE users SET used_seconds = used_seconds + ? WHERE id = ?',
      secondsUsed({ ...computer, now }),
      computer.userId
    )
    this.sql(
      'UPDATE computers SET metered_at = MAX(metered_at, ?) WHERE boat_id = ?',
      Math.min(now, computer.stopsAt),
      computer.boatId
    )
  }

  private setOn(boatId: string, meteredAt: number, stopsAt: number): void {
    this.sql(
      'UPDATE computers SET is_on = 1, metered_at = ?, stops_at = ?, changed_at = ? WHERE boat_id = ?',
      meteredAt,
      stopsAt,
      Date.now(),
      boatId
    )
  }

  private account(userId: string): Account | null {
    const [row] = this.sql('SELECT * FROM users WHERE id = ?', userId)
    return row ? toAccount(row) : null
  }

  private computers(userId: string): Computer[] {
    return this.sql('SELECT * FROM computers WHERE user_id = ?', userId).map(toComputer)
  }

  private sql(query: string, ...values: (string | number | null)[]) {
    return this.ctx.storage.sql.exec(query, ...values).toArray()
  }
}
