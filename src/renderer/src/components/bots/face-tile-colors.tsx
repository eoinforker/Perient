import type React from 'react'

type FaceInk = 'line' | 'accent'

// Lightness is fixed and only the hue is the tile's, so any bot color stays readable.
const INK: Record<FaceInk, readonly [top: string, bottom: string]> = {
  line: ['0.48 calc(c * 1.6)', '0.29 calc(c * 1.1)'],
  accent: ['0.66 calc(c * 1.9)', '0.58 calc(c * 1.8)']
}

export function faceTileBackground(tile: string): string {
  return `linear-gradient(160deg, oklch(from ${tile} 0.93 calc(c * 0.7) h), oklch(from ${tile} 0.78 calc(c * 1.35) h))`
}

export function FaceInkGradient({
  id,
  ink,
  tile
}: {
  id: string
  ink: FaceInk
  tile: string
}): React.JSX.Element {
  const [top, bottom] = INK[ink]
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="20" y1="6" x2="44" y2="58">
      <stop style={{ stopColor: `oklch(from ${tile} ${top} h)` }} />
      <stop offset="1" style={{ stopColor: `oklch(from ${tile} ${bottom} h)` }} />
    </linearGradient>
  )
}
