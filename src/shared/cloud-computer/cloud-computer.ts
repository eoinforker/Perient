import type { CerudenVmRecipe } from '../workspace-setup/ceruden-yaml-hook-types'

/** Reserved: repo and plugin recipes can't take this id, because it spends the user's Boat balance. */
export const CLOUD_COMPUTER_RECIPE_ID = 'ceruden-cloud-computer'

const BUILT_IN_STEP = 'ceruden:cloud-computer'

export const CLOUD_COMPUTER_RECIPE: CerudenVmRecipe = {
  id: CLOUD_COMPUTER_RECIPE_ID,
  name: 'Cloud computer',
  create: BUILT_IN_STEP,
  suspend: BUILT_IN_STEP,
  resume: BUILT_IN_STEP,
  destroy: BUILT_IN_STEP
}

export function isCloudComputerRecipe(recipe: Pick<CerudenVmRecipe, 'id'>): boolean {
  return recipe.id === CLOUD_COMPUTER_RECIPE_ID
}

export const CLOUD_COMPUTER_SIZES = ['small', 'default', 'large', 'xlarge'] as const
export type CloudComputerSize = (typeof CLOUD_COMPUTER_SIZES)[number]

/** Boat's list prices, docs.boat.dev/pricing, December 2026. */
export const CLOUD_COMPUTER_SPECS: Record<
  CloudComputerSize,
  { vcpu: number; memoryGB: number; dollarsPerHour: string; minimumPlan: number }
> = {
  small: { vcpu: 2, memoryGB: 4, dollarsPerHour: '0.018', minimumPlan: 20 },
  default: { vcpu: 4, memoryGB: 8, dollarsPerHour: '0.036', minimumPlan: 20 },
  large: { vcpu: 8, memoryGB: 16, dollarsPerHour: '0.072', minimumPlan: 100 },
  xlarge: { vcpu: 16, memoryGB: 32, dollarsPerHour: '0.20', minimumPlan: 250 }
}

/** Hours on before a computer stops itself; null leaves it on. */
export const CLOUD_COMPUTER_STOP_HOURS = [2, 8, 24, null] as const
export type CloudComputerStopHours = (typeof CLOUD_COMPUTER_STOP_HOURS)[number]

export type CloudComputerPreferences = {
  size: CloudComputerSize
  stopAfterHours: CloudComputerStopHours
  /** Copies this computer's GitHub login to each new one, so it can pull and push. */
  shareGitHubSignIn: boolean
}

export const DEFAULT_CLOUD_COMPUTER_PREFERENCES: CloudComputerPreferences = {
  size: 'default',
  stopAfterHours: 8,
  shareGitHubSignIn: false
}

export type CloudComputerStatus = CloudComputerPreferences & {
  key: 'none' | 'saved' | 'unreadable'
  /** Last four characters, so the user can tell which key is saved. */
  keyHint: string | null
}

export type CloudComputerKeyResult = { ok: true } | { ok: false; error: string; errorCode?: string }

export function parseCloudComputerPreferences(value: unknown): CloudComputerPreferences {
  const raw: { size?: unknown; stopAfterHours?: unknown; shareGitHubSignIn?: unknown } =
    value && typeof value === 'object' ? value : {}
  return {
    size:
      CLOUD_COMPUTER_SIZES.find((size) => size === raw.size) ??
      DEFAULT_CLOUD_COMPUTER_PREFERENCES.size,
    stopAfterHours:
      raw.stopAfterHours === null
        ? null
        : (CLOUD_COMPUTER_STOP_HOURS.find((hours) => hours === raw.stopAfterHours) ??
          DEFAULT_CLOUD_COMPUTER_PREFERENCES.stopAfterHours),
    shareGitHubSignIn: raw.shareGitHubSignIn === true
  }
}
