import { PICKABLE_BOT_MASCOT_IDS, type BotMascotId } from '../../../../../../shared/bot-avatar'

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** The same work keeps the same face on every launch. */
export function crewFaceFor(identity: string): BotMascotId {
  let hash = 2166136261
  for (let index = 0; index < identity.length; index += 1) {
    hash = Math.imul(hash ^ identity.charCodeAt(index), 16777619)
  }
  // FNV's low bits barely move between ids that differ only in their tail.
  hash ^= hash >>> 15
  return PICKABLE_BOT_MASCOT_IDS[(hash >>> 0) % PICKABLE_BOT_MASCOT_IDS.length]
}

/** Project colors may be CSS names; the tile only reads hex. */
export function crewTileColor(projectColor: string | null | undefined): string | null {
  return projectColor && HEX_COLOR.test(projectColor) ? projectColor.toLowerCase() : null
}
