/**
 * Adapted from raphaelsalaja/pond (`packages/theme/src/colors/tokens.ts`).
 * MIT License — Copyright (c) 2026 Raphael Salaja. See `resources/licenses/`.
 *
 * Low-level sRGB, Display P3, OKLab, and OKLCH conversions, gamut fitting,
 * WCAG 2 contrast calculation, bisection, and CSS color serialization.
 */

export type Gamut = 'srgb' | 'p3'
export type Rgb = readonly [number, number, number]

export type Lab = {
  l: number
  a: number
  b: number
}

/** Chroma is relative to sRGB; `fit` widens it for the target gamut. */
export type Lch = {
  l: number
  c: number
  h: number
}

const EPSILON = 1e-6
const P3_PLACES = 10_000

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

export function parseHex(input: string): Rgb | null {
  const raw = input.trim().replace(/^#/, '')
  const hexValue =
    raw.length === 3
      ? raw
          .split('')
          .map((ch) => `${ch}${ch}`)
          .join('')
      : raw
  if (!/^[0-9a-f]{6}$/i.test(hexValue)) {
    return null
  }
  const n = Number.parseInt(hexValue, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export const toLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4

const toGamma = (c: number): number => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

/** @see https://bottosson.github.io/posts/oklab/ */
export function linearToLab([r, g, b]: Rgb): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  }
}

export function labToLinear({ l: L, a, b }: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ]
}

/** Linear sRGB to linear Display P3, both D65. */
function linearToP3([r, g, b]: Rgb): Rgb {
  return [
    0.8224621209 * r + 0.1775378791 * g,
    0.0331941989 * r + 0.9668058011 * g,
    0.0170826307 * r + 0.0723974407 * g + 0.9105199286 * b
  ]
}

function p3ToLinear([r, g, b]: Rgb): Rgb {
  return [
    1.2249401763 * r - 0.2249401763 * g,
    -0.0420569547 * r + 1.0420569547 * g,
    -0.0196375546 * r - 0.0786360456 * g + 1.0982736001 * b
  ]
}

const lchToLab = ({ l, c, h }: Lch): Lab => ({
  l,
  a: c * Math.cos((h * Math.PI) / 180),
  b: c * Math.sin((h * Math.PI) / 180)
})

export function labToLch({ l, a, b }: Lab): Lch {
  const c = Math.hypot(a, b)
  return {
    l,
    c,
    h: c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
  }
}

export const mixLab = (from: Lab, to: Lab, t: number): Lab => ({
  l: from.l + (to.l - from.l) * t,
  a: from.a + (to.a - from.a) * t,
  b: from.b + (to.b - from.b) * t
})

const isInUnitCube = (rgb: Rgb): boolean => rgb.every((v) => v >= -EPSILON && v <= 1 + EPSILON)

function inGamut(linear: Rgb, gamut: Gamut): boolean {
  return isInUnitCube(gamut === 'srgb' ? linear : linearToP3(linear))
}

export function cMax(l: number, h: number, gamut: Gamut): number {
  if (l <= 0 || l >= 1) {
    return 0
  }
  let lo = 0
  let hi = 0.4
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) / 2
    if (inGamut(labToLinear(lchToLab({ l, c: mid, h })), gamut)) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return lo
}

/** Keeps a color's position relative to the sRGB edge, so P3 widens it without leaving either gamut. */
function fit({ l, c, h }: Lch, gamut: Gamut): Lch {
  const lightness = clamp(l, 0, 1)
  if (c <= 0) {
    return { l: lightness, c: 0, h }
  }
  const srgbMax = cMax(lightness, h, 'srgb')
  if (srgbMax <= 0) {
    return { l: lightness, c: 0, h }
  }
  const relative = Math.min(c / srgbMax, 1)
  const max = gamut === 'srgb' ? srgbMax : cMax(lightness, h, gamut)
  return { l: lightness, c: relative * max, h }
}

/** Output rounds to 8-bit hex or 4-place P3, so contrast is measured on the rounded color that ships. */
export function shown(linear: Rgb, gamut: Gamut): Rgb {
  if (gamut === 'p3' && !isInUnitCube(linear)) {
    const [r = 0, g = 0, b = 0] = linearToP3(linear).map((v) =>
      toLinear(Math.round(clamp(toGamma(v), 0, 1) * P3_PLACES) / P3_PLACES)
    )
    return p3ToLinear([r, g, b])
  }
  const [r = 0, g = 0, b = 0] = linear.map((v) =>
    toLinear(Math.round(clamp(toGamma(v), 0, 1) * 255) / 255)
  )
  return [r, g, b]
}

export const linearOf = (color: Lch, gamut: Gamut): Rgb =>
  shown(labToLinear(lchToLab(fit(color, gamut))), gamut)

/** WCAG 2 relative luminance; linear sRGB is valid for P3 colors because Y is linear. */
const luminance = ([r, g, b]: Rgb): number => 0.2126 * r + 0.7152 * g + 0.0722 * b

export function wcag(a: Rgb, b: Rgb): number {
  const la = Math.max(0, luminance(a))
  const lb = Math.max(0, luminance(b))
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Smallest t in [0, 1] where `reaches` turns true; 1 when it never does. */
export function bisect(reaches: (t: number) => boolean): number {
  if (!reaches(1)) {
    return 1
  }
  let lo = 0
  let hi = 1
  for (let i = 0; i < 20; i += 1) {
    const mid = (lo + hi) / 2
    if (reaches(mid)) {
      hi = mid
    } else {
      lo = mid
    }
  }
  return hi
}

export function formatHex(linear: Rgb): string {
  return `#${linear
    .map((v) =>
      Math.round(clamp(toGamma(v), 0, 1) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

const fixed = (value: number, places: number): string => String(Number(value.toFixed(places)))

export function emitColor(linear: Rgb, gamut: Gamut): string {
  if (gamut === 'srgb' || isInUnitCube(linear)) {
    return formatHex(linear)
  }
  const [r = 0, g = 0, b = 0] = linearToP3(linear).map((v) => clamp(toGamma(v), 0, 1))
  return `color(display-p3 ${fixed(r, 4)} ${fixed(g, 4)} ${fixed(b, 4)})`
}

function encoded(linear: Rgb, gamut: Gamut): Rgb {
  const space = gamut === 'srgb' ? linear : linearToP3(linear)
  return [
    clamp(toGamma(space[0]), 0, 1),
    clamp(toGamma(space[1]), 0, 1),
    clamp(toGamma(space[2]), 0, 1)
  ]
}

/** The most transparent color that composites over `bg` to `target`. */
export function emitAlpha(target: Rgb, bg: Rgb, wide: Gamut): string {
  const gamut = isInUnitCube(target) && isInUnitCube(bg) ? 'srgb' : wide
  const t = encoded(target, gamut)
  const b = encoded(bg, gamut)
  const needed = t.map((v, i) => {
    const base = b[i] ?? 0
    if (v > base) {
      return (v - base) / (1 - base)
    }
    if (v < base) {
      return (base - v) / base
    }
    return 0
  })
  const alpha = clamp(Math.ceil(Math.max(...needed) * 1000) / 1000, 0, 1)
  const channel = (i: number): number => {
    const base = b[i] ?? 0
    return alpha === 0 ? base : clamp(base + ((t[i] ?? 0) - base) / alpha, 0, 1)
  }
  const a = fixed(alpha, 3)
  if (gamut === 'srgb') {
    const c = (i: number): string => fixed(channel(i) * 255, 1)
    return `rgb(${c(0)} ${c(1)} ${c(2)} / ${a})`
  }
  const c = (i: number): string => fixed(channel(i), 4)
  return `color(display-p3 ${c(0)} ${c(1)} ${c(2)} / ${a})`
}

export function readColor(input: string, fallback: string): Rgb {
  const [r, g, b] = parseHex(input) ?? parseHex(fallback) ?? [0, 0, 0]
  return [toLinear(r), toLinear(g), toLinear(b)]
}
