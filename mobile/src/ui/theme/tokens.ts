import { Platform, StyleSheet } from 'react-native'

// Ceruden Mobile foundations, copied from the Paper file "Ceruden Mobile" (Foundations page).
// Values are Paper's as drawn; the board each group comes from is named above it.

// Color: semantic tokens, matching src/theme/mobile-theme.ts in light and dark.
export const lightColors = {
  background: '#FFFFFF',
  backgroundGrouped: '#F0EDE6',
  card: '#FCFBF8',
  popover: '#FFFFFF',
  foreground: '#16140F',
  mutedForeground: '#5F594D',
  faintForeground: '#867F71',
  fill: '#2620140F',
  fillHover: '#26201417',
  fillPressed: '#2620141F',
  separator: '#DDD8CD',
  input: '#CFC9BC',
  borderStrong: '#B7B0A1',
  primary: '#0A76AA',
  primaryForeground: '#F6F9FC',
  brand: '#0A76AA',
  brandPressed: '#0A547C',
  brandSubtle: '#E7F3F9',
  brandSubtlePressed: '#D2E8F3',
  brandBorder: '#9CCBE2',
  brandRing: '#4F9FC4',
  brandText: '#0A76AA',
  brandForeground: '#F6F9FC',
  overlay: 'rgba(22, 20, 15, 0.56)',
  success: '#13683F',
  successSubtle: '#E6F3EC',
  successText: '#0C4D2E',
  warning: '#FFC53D',
  warningSubtle: '#FFF7C2',
  warningText: '#AB6400',
  warningForeground: '#4F3422',
  danger: '#E5484D',
  dangerSubtle: '#FEEBEC',
  dangerText: '#CE2C31',
  info: '#0090FF',
  infoSubtle: '#E6F4FE',
  infoText: '#0D74CE'
} as const

export type UiColorName = keyof typeof lightColors
export type UiColors = Readonly<Record<UiColorName, string>>

// Dark mode: night surfaces, a cream primary and the cerulean brand accent.
export const darkColors: UiColors = {
  background: '#0B0F13',
  backgroundGrouped: '#0B0F13',
  card: '#12181E',
  popover: '#182028',
  foreground: '#F4F0E6',
  mutedForeground: '#A7B2BA',
  faintForeground: '#8B98A2',
  fill: '#A7C8DC14',
  fillHover: '#A7C8DC1F',
  fillPressed: '#A7C8DC29',
  separator: '#232C34',
  input: '#34424E',
  borderStrong: '#4A5B69',
  primary: '#F4F0E6',
  primaryForeground: '#0B0F13',
  brand: '#17A0DF',
  brandPressed: '#0F86C0',
  brandSubtle: '#10242F',
  brandSubtlePressed: '#143141',
  brandBorder: '#1F5470',
  brandRing: '#3F8DB2',
  brandText: '#17A0DF',
  brandForeground: '#0B0F13',
  overlay: 'rgba(4, 7, 10, 0.88)',
  success: '#67C6FF',
  successSubtle: '#10242F',
  successText: '#7CD0FF',
  warning: '#FFC53D',
  warningSubtle: '#302008',
  warningText: '#FFCA16',
  warningForeground: '#4F3422',
  danger: '#E5484D',
  dangerSubtle: '#3B1219',
  dangerText: '#FF9592',
  info: '#0090FF',
  infoSubtle: '#0D2847',
  infoText: '#70B8FF'
}

// Hazel: dark mode on warm walnut surfaces.
export const hazelColors: UiColors = {
  ...darkColors,
  background: '#14110B',
  backgroundGrouped: '#14110B',
  card: '#1B1710',
  popover: '#221C13',
  foreground: '#F5EFE2',
  mutedForeground: '#B0A58F',
  faintForeground: '#8C816C',
  fill: '#FFEFB714',
  fillHover: '#FFEFB71F',
  fillPressed: '#FFEFB729',
  separator: '#342C1F',
  input: '#463C2B',
  borderStrong: '#5E513B',
  primary: '#F3E9D2',
  primaryForeground: '#17130B',
  overlay: 'rgba(10, 8, 5, 0.88)',
  brandForeground: '#17130B'
}

// Space: 4 pt grid. Inside a group 4–12, between groups 24–32. 10, 11 and 13 exist for control heights.
export const space = {
  0.5: 2,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  11: 44,
  12: 48,
  13: 52,
  16: 64
} as const

// Screen margin and row inset: 16, or 20 on phones 414 pt and wider.
const WIDE_PHONE_MIN_WIDTH = 414

export function screenMargin(windowWidth: number): number {
  return windowWidth >= WIDE_PHONE_MIN_WIDTH ? space[5] : space[4]
}

// Radius: inner radius = outer radius − padding, so nested corners share one centre.
export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 28,
  full: 9999
} as const

// Borders: hairline separators (StyleSheet.hairlineWidth), 1 pt input and floating rings, 2 pt brand focus.
export const borderWidth = {
  // react-native-web's hairlineWidth is 1 px; Paper's hairline is 0.5.
  hairline: Platform.OS === 'web' ? 0.5 : StyleSheet.hairlineWidth,
  input: 1,
  focus: 2
} as const

// Touch: 44 pt hit areas (HIG; Android's 48 dp comes from hitSlop), control heights from Apple's scale.
export const hitTarget = 44

export const controlHeight = {
  compact: 32,
  default: 44,
  prominent: 52
} as const
