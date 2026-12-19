/**
 * Adapted from raphaelsalaja/pond (`packages/theme/src/colors/tokens.ts`, `ramps.ts`).
 * MIT License — Copyright (c) 2026 Raphael Salaja. See `resources/licenses/`.
 *
 * Solves contrast-checked 12-step OKLCH gray, accent, and hue ramps (sRGB and Display P3)
 * from a theme's background, foreground, accent, and optional contrast level (0–100).
 */

import {
  bisect,
  clamp,
  cMax,
  emitAlpha,
  emitColor,
  formatHex,
  labToLch,
  labToLinear,
  linearOf,
  linearToLab,
  mixLab,
  parseHex,
  readColor,
  shown,
  toLinear,
  wcag,
  type Gamut,
  type Lab,
  type Lch,
  type Rgb
} from './oklch-color-math'
import {
  ACCENT_ROLES,
  CONTRAST_STRETCH,
  DANGER_ROLES,
  DARK_GRAY_ROLES,
  DARK_TINT_CHROMA,
  DEFAULT_THEMES,
  FALLBACK,
  FIXED_TOKENS,
  GRAY_ROLES,
  GRAY_TARGETS,
  HUE_NAMES,
  HUE_RAMPS,
  HUE_SOLID_CHROMA,
  MAX_FILL_SHIFT,
  PALETTE_ROLES,
  SELECTORS,
  TEXT_MIN,
  TEXT_STRONG_MIN,
  TINT_CHROMA,
  WHITE,
  type ThemeInput,
  type ThemeMode,
  type ThemeTokenName,
  type ThemeTokens
} from './oklch-token-ramps'

export type { Gamut, ThemeInput, ThemeMode, ThemeTokenName, ThemeTokens }
export { DEFAULT_THEMES, HUE_NAMES }

type SolverContext = {
  gamut: Gamut
  mode: ThemeMode
  bg: Lab
  bgLinear: Rgb
  /** Lightness a tint moves toward as it gains contrast. */
  toward: number
}

type Scale = {
  steps: Lch[]
  contrast: Lch
}

type ScaleTargets = {
  tints: readonly number[]
  text: number
  textStrong: number
  textAgainst: Rgb
}

type TokenEntries = [string, string][]

/** Moves lightness from the background toward the text until the color reaches `target` against `against`. */
function solveLightness(
  h: number,
  c: number,
  target: number,
  against: Rgb,
  ctx: SolverContext
): Lch {
  const at = (t: number): Lch => ({ l: ctx.bg.l + (ctx.toward - ctx.bg.l) * t, c, h })
  return at(bisect((x) => wcag(linearOf(at(x), ctx.gamut), against) >= target))
}

function hoverColor({ l, c, h }: Lch): Lch {
  return l > 0.4 ? { l: l - 0.03 / (l + 0.1), c: c * 0.93, h } : { l: l + 0.03 / (l + 0.1), c, h }
}

/** White when it reaches 4.5:1, else a dark ink in the solid's hue; the better of the two if neither does. */
function onColor(solid: Lch, gamut: Gamut): Lch {
  const fill = linearOf(solid, gamut)
  const ink: Lch = { l: 0.25, c: Math.max(0.08 * solid.c, 0.04), h: solid.h }
  const white = wcag(linearOf(WHITE, gamut), fill)
  const dark = wcag(linearOf(ink, gamut), fill)
  if (white >= TEXT_MIN) {
    return WHITE
  }
  if (dark >= TEXT_MIN) {
    return ink
  }
  return white >= dark ? WHITE : ink
}

/** The `-contrast` color for any hex fill, by the same rule the hue tokens use. Null when `fill` isn't hex. */
export function contrastOnHex(fill: string): string | null {
  const rgb = parseHex(fill)
  if (!rgb) {
    return null
  }
  const [r, g, b] = rgb
  const solid = labToLch(linearToLab([toLinear(r), toLinear(g), toLinear(b)]))
  return formatHex(linearOf(onColor(solid, 'srgb'), 'srgb'))
}

/** Darkens the accent at constant hue until white text reaches 4.5:1, or null if that would drift too far. */
function whiteFill(seed: Lch, gamut: Gamut): Lch | null {
  const white = linearOf(WHITE, gamut)
  const at = (t: number): Lch => ({ ...seed, l: seed.l - MAX_FILL_SHIFT * t })
  if (wcag(white, linearOf(seed, gamut)) >= TEXT_MIN) {
    return seed
  }
  if (wcag(white, linearOf(at(1), gamut)) < TEXT_MIN) {
    return null
  }
  return at(bisect((t) => wcag(white, linearOf(at(t), gamut)) >= TEXT_MIN))
}

/** Keeps a solid whose text already reaches 4.5:1, else darkens it just enough for white text. */
function readableSolid(solid: Lch, gamut: Gamut): Lch {
  const text = linearOf(onColor(solid, gamut), gamut)
  if (wcag(text, linearOf(solid, gamut)) >= TEXT_MIN) {
    return solid
  }
  return whiteFill(solid, gamut) ?? solid
}

function tintedScale(
  seed: Lch,
  solid: Lch,
  contrastColor: Lch,
  targets: ScaleTargets,
  ctx: SolverContext
): Scale {
  const tint = ctx.mode === 'dark' ? DARK_TINT_CHROMA : 1
  const steps = TINT_CHROMA.map((chroma, i) =>
    solveLightness(seed.h, seed.c * chroma * tint, targets.tints[i] ?? 1, ctx.bgLinear, ctx)
  )
  const textChroma = Math.max(seed.c * tint, solid.c)
  steps.push(
    solid,
    hoverColor(solid),
    solveLightness(seed.h, textChroma, targets.text, targets.textAgainst, ctx),
    solveLightness(seed.h, textChroma * 0.7, targets.textStrong, targets.textAgainst, ctx)
  )
  return { steps, contrast: contrastColor }
}

/** Every `--perient-*` color role, picked from the ramps `solveScales` builds. */
export function buildThemeTokens(input: ThemeInput, gamut: Gamut = 'srgb'): ThemeTokens {
  const { mode, tokens: steps } = solveScales(input, gamut)
  const step = (name: string): string => steps[`--perient-${name}`] ?? ''
  const tokens: Record<ThemeTokenName, string> = {}
  const grayRoles = mode === 'dark' ? DARK_GRAY_ROLES : GRAY_ROLES
  for (const [role, source] of Object.entries(grayRoles)) {
    tokens[`--perient-${role}`] = step(source)
  }
  const pick = (name: string, ramp: string, roles: Record<string, string>): void => {
    for (const [suffix, source] of Object.entries(roles)) {
      tokens[`--perient-${name}${suffix}`] = step(`${ramp}-${source}`)
    }
  }
  pick('accent', 'accent', ACCENT_ROLES)
  pick('danger', 'red', DANGER_ROLES)
  for (const name of HUE_NAMES) {
    pick(name, name, PALETTE_ROLES)
  }
  return { mode, tokens }
}

/** Solves the 12-step gray, accent, and hue ramps that the roles are picked from. */
export function solveScales(input: ThemeInput, gamut: Gamut = 'srgb'): ThemeTokens {
  const bgLinear = readColor(input.background, FALLBACK.background)
  const fgLinear = readColor(input.foreground, FALLBACK.foreground)
  const bg = linearToLab(bgLinear)
  const fg = linearToLab(fgLinear)
  const mode: ThemeMode = bg.l < fg.l ? 'dark' : 'light'
  const contrast =
    input.contrast !== undefined && Number.isFinite(input.contrast) ? input.contrast : 50
  const stretch = CONTRAST_STRETCH ** ((clamp(contrast, 0, 100) - 50) / 50)
  const stretched = (ratio: number): number => (ratio - 1) * stretch + 1
  const maxRatio = wcag(bgLinear, fgLinear)
  const targets = GRAY_TARGETS[mode]
  const along = (t: number): Rgb => shown(labToLinear(mixLab(bg, fg, t)), gamut)
  const solveGray = (target: number, against: Rgb): Rgb =>
    along(bisect((t) => wcag(along(t), against) >= target))

  const gray: Rgb[] = [bgLinear]
  let previous = 1
  for (let i = 0; i < 9; i += 1) {
    const target = Math.min(Math.max(stretched(targets[i] ?? 1), previous * 1.02), maxRatio * 0.92)
    gray.push(solveGray(target, bgLinear))
    previous = target
  }
  const gray2 = gray[1] ?? bgLinear
  const fgOnGray2 = wcag(fgLinear, gray2)
  const grayText = Math.min(
    Math.max(TEXT_MIN, stretched(targets[9] ?? 1), previous * 1.05),
    fgOnGray2 * 0.8
  )
  gray.push(solveGray(grayText, gray2), fgLinear)

  const scaleTargets: ScaleTargets = {
    tints: gray.slice(0, 8).map((rgb, i) => Math.max(wcag(rgb, bgLinear), 1 + 0.015 * (i + 1))),
    text: Math.max(TEXT_MIN, 1 + (grayText - 1) * 0.45),
    textStrong: Math.max(TEXT_STRONG_MIN, fgOnGray2 * 0.75),
    textAgainst: gray2
  }
  const ctx: SolverContext = { gamut, mode, bg, bgLinear, toward: mode === 'light' ? 0 : 1 }
  const accentSeed = labToLch(linearToLab(readColor(input.accent, FALLBACK.accent)))
  const accentFill = whiteFill(accentSeed, gamut)
  const accentSolid = accentFill ?? accentSeed
  const accent = tintedScale(
    accentSeed,
    accentSolid,
    accentFill ? WHITE : onColor(accentSolid, gamut),
    scaleTargets,
    ctx
  )

  const tokens: Record<ThemeTokenName, string> = {}
  const writeSteps = (name: string, steps: readonly Rgb[], alpha: boolean): void => {
    for (const [i, color] of steps.entries()) {
      tokens[`--perient-${name}-${i + 1}`] = emitColor(color, gamut)
    }
    if (!alpha) {
      return
    }
    for (const [i, color] of steps.entries()) {
      tokens[`--perient-${name}-a${i + 1}`] = emitAlpha(color, bgLinear, gamut)
    }
  }
  const writeScale = (name: string, scale: Scale, alpha: boolean): void => {
    writeSteps(
      name,
      scale.steps.map((color) => linearOf(color, gamut)),
      alpha
    )
    tokens[`--perient-${name}-contrast`] = emitColor(linearOf(scale.contrast, gamut), gamut)
  }

  writeSteps('gray', gray, true)
  writeScale('accent', accent, true)
  for (const [name, ramp] of Object.entries(HUE_RAMPS)) {
    const seed: Lch = { l: ramp.lightness, c: ramp.chroma, h: ramp.hue }
    const solid = readableSolid(
      { ...seed, c: cMax(ramp.lightness, ramp.hue, 'srgb') * HUE_SOLID_CHROMA },
      gamut
    )
    writeScale(name, tintedScale(seed, solid, onColor(solid, gamut), scaleTargets, ctx), false)
  }

  return { mode, tokens }
}

const isScaleToken = (name: string): boolean =>
  !HUE_NAMES.some((hue) => name === `--perient-${hue}` || name.startsWith(`--perient-${hue}-`))

function tokenEntries(
  themes: Record<ThemeMode, ThemeInput>,
  mode: ThemeMode,
  gamut: Gamut,
  scale: boolean
): TokenEntries {
  return Object.entries(buildThemeTokens(themes[mode], gamut).tokens).filter(
    ([name]) => isScaleToken(name) === scale
  )
}

function formatBlock(selector: string, lines: readonly string[], indent = ''): string {
  const head = selector
    .split('\n')
    .map((part) => `${indent}${part}`)
    .join('\n')
  const body = lines.map((line) => (line ? `${indent}  ${line}` : '')).join('\n')
  return `${head} {\n${body}\n${indent}}`
}

const declareToken = ([name, value]: [string, string]): string => `${name}: ${value};`

function formatThemeBlocks(themes: Record<ThemeMode, ThemeInput>, scale: boolean): string {
  const modes: readonly ThemeMode[] = ['light', 'dark']
  const srgb = modes.map((mode) =>
    formatBlock(SELECTORS[mode], tokenEntries(themes, mode, 'srgb', scale).map(declareToken))
  )
  const p3 = modes.map((mode) => {
    const base = new Map(tokenEntries(themes, mode, 'srgb', scale))
    const wide = tokenEntries(themes, mode, 'p3', scale).filter(
      ([name, value]) => base.get(name) !== value
    )
    return formatBlock(SELECTORS[mode], wide.map(declareToken), '  ')
  })
  return `${srgb.join('\n\n')}\n\n@media (color-gamut: p3) {\n${p3.join('\n\n')}\n}`
}

/** Builds CSS for fixed media tokens plus hue palette roles (sRGB + Display P3). */
export function buildColorsCss(themes: Record<ThemeMode, ThemeInput> = DEFAULT_THEMES): string {
  return `${formatBlock(':root', Object.entries(FIXED_TOKENS).map(declareToken))}\n\n${formatThemeBlocks(themes, false)}\n`
}

/** Builds CSS for gray, accent, and danger semantic role tokens (sRGB + Display P3). */
export function buildTokensCss(themes: Record<ThemeMode, ThemeInput> = DEFAULT_THEMES): string {
  return `${formatThemeBlocks(themes, true)}\n`
}
