import Svg, { Path } from 'react-native-svg'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'

type Props = {
  size?: number
  color?: string
}

// The Ceruden bracket fox: a fox face drawn as < and >, with sleepy eyes.
export function CerudenLogo({ size = 24, color: colorProp }: Props) {
  const colors = useMobileColors()
  const color = colorProp ?? colors.textPrimary
  return (
    <Svg width={size} height={size} viewBox="-2 -2 68 68" fill="none">
      <Path
        d="M27.5 19.5L18 3L6.5 31L25.5 50.5M36.5 19.5L46 3L57.5 31L38.5 50.5"
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M28.4 56.4H35.6L32 61Z"
        fill={color}
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <Path
        d="M20 30.5q3.5 3 7 0M37 30.5q3.5 3 7 0"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
    </Svg>
  )
}
