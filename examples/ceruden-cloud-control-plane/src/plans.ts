// What each plan includes, and how sizes use up its hours. No Workers imports, so it can be tested alone.
export const PLANS = {
  cloud: { includedSeconds: 100 * 3600, maxOn: 2 },
  pro: { includedSeconds: 300 * 3600, maxOn: 5 }
} as const
export type PlanId = keyof typeof PLANS

/** Hours are sold on the medium size; the others count in proportion to what they cost us. */
export const SIZE_WEIGHTS = { small: 0.5, default: 1, large: 2 } as const
export type Size = keyof typeof SIZE_WEIGHTS

export const MAX_ON_SECONDS = 24 * 3600
export const MIN_ON_SECONDS = 5 * 60
/** Boat charges for extra starts, so one account can't use them all. */
export const MAX_STARTS_PER_DAY = 40

export function isPlanId(value: unknown): value is PlanId {
  return value === 'cloud' || value === 'pro'
}

export function sizeOf(value: unknown, offered: string): Size | null {
  const known = value === 'small' || value === 'default' || value === 'large'
  return known && offered.split(',').includes(value) ? value : null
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
