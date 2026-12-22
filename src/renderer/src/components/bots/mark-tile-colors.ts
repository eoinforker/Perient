export const CREAM = '#fdf4e3'

/** The deep shade of a bot's tile that marks and shapes are drawn on. */
export function markTileBackground(tile: string): string {
  return `linear-gradient(165deg, oklch(from ${tile} 0.36 calc(c * 1.05) h), oklch(from ${tile} 0.6 calc(c * 1.5) h))`
}
