/**
 * Adapted from raphaelsalaja/pond (`packages/theme/src/colors/tokens.ts`, `ramps.ts`).
 * MIT License — Copyright (c) 2026 Raphael Salaja. See `resources/licenses/`.
 *
 * Ramp tables, semantic role mappings, default Perient Daylight/Hazel seeds,
 * and shared types consumed by `oklch-token-solver.ts`.
 */

import type { Lch } from './oklch-color-math'

export type ThemeMode = 'light' | 'dark'

export type ThemeInput = {
  background: string
  foreground: string
  accent: string
  /** 0 to 100, where 50 is the default look. */
  contrast?: number
}

export type ThemeTokenName = `--perient-${string}`

export type ThemeTokens = {
  mode: ThemeMode
  tokens: Record<ThemeTokenName, string>
}

export type Ramp = {
  hue: number
  chroma: number
  /** Step 9's lightness. Warm hues sit high and take dark text so they avoid turning muddy. */
  lightness: number
}

/** The palette for selectable hues, in picker order. Red also seeds the danger role. */
export const HUE_RAMPS = {
  red: { hue: 25, chroma: 0.2, lightness: 0.65 },
  orange: { hue: 50, chroma: 0.18, lightness: 0.73 },
  gold: { hue: 75, chroma: 0.15, lightness: 0.83 },
  yellow: { hue: 100, chroma: 0.16, lightness: 0.9 },
  lime: { hue: 128, chroma: 0.18, lightness: 0.87 },
  green: { hue: 150, chroma: 0.17, lightness: 0.72 },
  jade: { hue: 168, chroma: 0.14, lightness: 0.72 },
  teal: { hue: 185, chroma: 0.12, lightness: 0.72 },
  cyan: { hue: 210, chroma: 0.12, lightness: 0.75 },
  blue: { hue: 250, chroma: 0.15, lightness: 0.65 },
  indigo: { hue: 275, chroma: 0.17, lightness: 0.62 },
  violet: { hue: 292, chroma: 0.19, lightness: 0.62 },
  purple: { hue: 310, chroma: 0.21, lightness: 0.64 },
  magenta: { hue: 328, chroma: 0.22, lightness: 0.66 },
  pink: { hue: 350, chroma: 0.21, lightness: 0.66 }
} as const satisfies Record<string, Ramp>

export const HUE_NAMES = Object.keys(HUE_RAMPS)

/** WCAG 2 ratio against gray-1 for gray steps 2 to 11 at contrast 50. */
export const GRAY_TARGETS = {
  light: [1.07, 1.15, 1.26, 1.42, 1.7, 2.1, 2.79, 4.02, 6.36, 10.77],
  dark: [1.03, 1.08, 1.16, 1.3, 1.57, 2.03, 2.86, 4.31, 6.76, 10.75]
} as const satisfies Record<ThemeMode, readonly number[]>

export const TINT_CHROMA = [0.16, 0.32, 0.51, 0.69, 0.85, 0.95, 1, 1] as const
export const DARK_TINT_CHROMA = 0.6
export const HUE_SOLID_CHROMA = 0.95
export const TEXT_MIN = 4.5
export const TEXT_STRONG_MIN = 7
export const MAX_FILL_SHIFT = 0.3
export const CONTRAST_STRETCH = 1.6

export const FALLBACK: Omit<ThemeInput, 'contrast'> = {
  background: '#ffffff',
  foreground: '#16140f',
  accent: '#0c3723'
}

export const WHITE: Lch = { l: 1, c: 0, h: 0 }

/** Default Perient Daylight and Hazel seeds matching `main.css`. */
export const DEFAULT_THEMES = {
  light: {
    accent: '#0c3723',
    background: '#ffffff',
    foreground: '#16140f',
    contrast: 50
  },
  dark: {
    accent: '#0c3723',
    background: '#14110b',
    foreground: '#f5efe2',
    contrast: 50
  }
} as const satisfies Record<ThemeMode, ThemeInput>

export const SELECTORS = {
  light: ':root:not(.dark),\n.light',
  dark: '.dark'
} as const satisfies Record<ThemeMode, string>

export const FIXED_TOKENS = {
  '--perient-media-foreground-primary': 'oklch(1 0 0 / 0.81)',
  '--perient-media-foreground-secondary': 'oklch(1 0 0 / 0.59)',
  '--perient-media-surface-primary': 'oklch(1 0 0 / 0.07)',
  '--perient-media-surface-secondary': 'oklch(1 0 0 / 0.135)',
  '--perient-media-surface-tertiary': 'oklch(1 0 0 / 0.285)',
  '--perient-media-border': 'oklch(1 0 0 / 0.435)',
  '--perient-media-edge': 'oklch(0 0 0 / 0.36)',
  '--perient-media-background': 'oklch(0 0 0 / 0.68)',
  '--perient-scrim': 'light-dark(oklch(0 0 0 / 0.25), oklch(0 0 0 / 0.4))',
  '--perient-sheen': 'linear-gradient(oklch(1 0 0 / 0.07), oklch(1 0 0 / 0.03))'
} as const

export const GRAY_ROLES = {
  'background-primary': 'gray-1',
  'background-secondary': 'gray-2',
  'background-tertiary': 'gray-3',
  'background-elevated': 'gray-1',
  'background-inverse': 'gray-12',
  'surface-primary': 'gray-a2',
  'surface-secondary': 'gray-a3',
  'surface-tertiary': 'gray-a4',
  'border-subtle': 'gray-a4',
  'border-strong': 'gray-a5',
  'foreground-primary': 'gray-12',
  'foreground-secondary': 'gray-11',
  'foreground-tertiary': 'gray-10',
  'foreground-inverse': 'gray-1'
} as const

/** Dark elevated surfaces lift a few gray steps instead of casting heavier shadows. */
export const DARK_GRAY_ROLES = {
  ...GRAY_ROLES,
  'background-elevated': 'gray-4'
} as const

export const DANGER_ROLES = {
  '': '9',
  '-hover': '10',
  '-foreground': '11',
  '-tint': '3',
  '-border': '6',
  '-contrast': 'contrast'
} as const

export const ACCENT_ROLES = {
  ...DANGER_ROLES,
  '-tint': 'a3',
  '-border': 'a7'
} as const

export const PALETTE_ROLES = {
  '': '9',
  '-tint': '3',
  '-border': '6',
  '-contrast': 'contrast'
} as const
