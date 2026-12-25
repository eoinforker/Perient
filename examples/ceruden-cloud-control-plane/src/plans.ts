// What each plan includes, and how sizes use up its hours. No Workers imports, so it can be tested alone.
export const PLANS = {
  cloud: { dollars: 15, includedSeconds: 200 * 3600, maxOn: 5, maxKept: 10 },
  pro: { dollars: 39, includedSeconds: 600 * 3600, maxOn: 10, maxKept: 25 }
} as const
export type PlanId = keyof typeof PLANS

/** Bought one at a time by someone with a plan. Used after the plan's own hours, and kept until then. */
export const EXTRA_HOURS = { dollars: 10, seconds: 100 * 3600 } as const

/** Hours are sold on the medium size; the others count in proportion to what they cost us. */
export const SIZE_WEIGHTS = { small: 0.5, default: 1, large: 2 } as const
export type Size = keyof typeof SIZE_WEIGHTS

/** A computer with work to do gets more time before this runs out; one we lose track of stops by itself. */
export const MAX_ON_SECONDS = 4 * 3600
export const MIN_ON_SECONDS = 5 * 60
export const FREE_STARTS_PER_DAY = 10
export const MAX_STARTS_PER_DAY = 20
/** Boat charges us for starts above our plan's share, so a day's extra starts are paid for in hours. */
export const EXTRA_START_SECONDS = 3600
/** Boat starts kept free per customer: the ten above, and the odd one that keeps a sleeping disk alive. */
const STARTS_SET_ASIDE = 12

/** New sign-ups wait beyond this, so we never sell more starts than our Boat plan includes. */
export function maxCustomers(boatStartsPerDay: number): number {
  return Math.floor(boatStartsPerDay / STARTS_SET_ASIDE)
}

export function isPlanId(value: unknown): value is PlanId {
  return value === 'cloud' || value === 'pro'
}

export function sizeOf(value: unknown, offered: string): Size | null {
  const known = value === 'small' || value === 'default' || value === 'large'
  return known && offered.split(',').includes(value) ? value : null
}

/** Takes what went past the plan out of the extra hours, before the month or the plan changes. */
export function bankExtraSeconds(args: {
  usedSeconds: number
  includedSeconds: number
  extraSeconds: number
}): { usedSeconds: number; extraSeconds: number } {
  const over = Math.max(0, args.usedSeconds - args.includedSeconds)
  return {
    usedSeconds: args.usedSeconds - over,
    extraSeconds: Math.max(0, args.extraSeconds - over)
  }
}

/** Plan seconds used between two moments. Never charges past the time Boat was told to stop. */
export function secondsUsed(args: {
  size: Size
  meteredAt: number
  stopsAt: number
  now: number
}): number {
  const until = Math.min(args.now, args.stopsAt)
  return (Math.max(0, until - args.meteredAt) / 1000) * SIZE_WEIGHTS[args.size]
}

/** How long a computer may stay on without the account ever passing its hours; null when too little is left. */
export function allowedOnSeconds(args: {
  size: Size
  requestedSeconds: number | null
  includedSeconds: number
  usedSeconds: number
  /** What computers already on could still use before they stop. */
  reservedSeconds: number
}): number | null {
  const left = args.includedSeconds - args.usedSeconds - args.reservedSeconds
  const affordable = Math.floor(left / SIZE_WEIGHTS[args.size])
  const wanted = Math.max(MIN_ON_SECONDS, Math.floor(args.requestedSeconds ?? MAX_ON_SECONDS))
  const seconds = Math.min(wanted, MAX_ON_SECONDS, affordable)
  return seconds >= MIN_ON_SECONDS ? seconds : null
}
