import Svg, { Path } from 'react-native-svg'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'

type Props = {
  size?: number
  color?: string
}

// The Ceruden fox: letter-weight stroke, 45 degree sides, sleepy eyes.
export function CerudenLogo({ size = 24, color: colorProp }: Props) {
  const colors = useMobileColors()
  const color = colorProp ?? colors.textPrimary
  return (
    <Svg width={size} height={size} viewBox="2 2 60 60" fill="none">
      <Path
        d="M24 22L16 10L8 26.8V30L32 54L56 30V26.8L48 10L40 22"
        stroke={color}
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M28.8 40.8H35.2L32 45Z"
        fill={color}
        stroke={color}
        strokeWidth={2.8}
        strokeLinejoin="round"
      />
      <Path
        d="M18.8 29.6q3.2 3 6.4 0M38.8 29.6q3.2 3 6.4 0"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </Svg>
  )
}
