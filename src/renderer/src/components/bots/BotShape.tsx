import { useId } from 'react'
import type React from 'react'
import type { BotMascotId } from '../../../../shared/bot-avatar'
import { BOT_SHAPE_ART } from './bot-shape-art'
import { FaceInkGradient, faceTileBackground } from './face-tile-colors'

/** The quiet face style: no animals, only forms built from the logo's parts. */
export function BotShape({ id, tile }: { id: BotMascotId; tile: string }): React.JSX.Element {
  const inkId = useId()
  const { line, accent, nose } = BOT_SHAPE_ART[id]
  const accentInk = `url(#${inkId}accent)`
  return (
    <svg
      viewBox="-10 -10 84 84"
      className="absolute inset-0 size-full"
      style={{ background: faceTileBackground(tile) }}
    >
      <defs>
        <FaceInkGradient id={`${inkId}line`} ink="line" tile={tile} />
        <FaceInkGradient id={`${inkId}accent`} ink="accent" tile={tile} />
      </defs>
      <g fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <path
          d={accent}
          stroke={accentInk}
          strokeWidth={nose ? 3 : undefined}
          fill={accent.endsWith('Z') ? accentInk : undefined}
        />
        <path d={line} stroke={`url(#${inkId}line)`} />
      </g>
    </svg>
  )
}
