import Svg, { Path } from 'react-native-svg'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'

const BRACKET_ASPECT = 20 / 64

export function brandBracketWidth(height: number): number {
  return height * BRACKET_ASPECT
}

/** One square bracket in the fox mark's own stroke, so a pair frames it as one drawing. */
export function BrandBracket({ side, height }: { side: 'left' | 'right'; height: number }) {
  const colors = useMobileColors()
  return (
    <Svg
      width={brandBracketWidth(height)}
      height={height}
      viewBox={side === 'left' ? '0 0 20 64' : '44 0 20 64'}
      fill="none"
    >
      <Path
        d={side === 'left' ? 'M15 5H6V59H15' : 'M49 5H58V59H49'}
        stroke={colors.brandSky}
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}
