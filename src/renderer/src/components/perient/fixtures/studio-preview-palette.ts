export type PreviewVariantId =
  | 'baseline-dark'
  | 'baseline-light'
  | 'daylight'
  | 'hazel'
  | 'split'
  | 'north'

export type StudioPreviewPalette = {
  isDarkSheet: boolean
  isHazel: boolean
  isNorth: boolean
  border: string
  panelBg: string
  fieldBg: string
  canvasBg: string
  cardBg: string
  accentBg: string
  accentFg: string
  guideColor: string
  pinColor: string
  pinFg: string
}

export function getStudioPreviewPalette(variant: PreviewVariantId): StudioPreviewPalette {
  const isHazel = variant === 'hazel'
  const isNorth = variant === 'north'
  const isDarkSheet = variant === 'baseline-dark' || isHazel || isNorth
  return {
    isDarkSheet,
    isHazel,
    isNorth,
    border: isHazel
      ? 'rgb(255 239 183 / 0.1)'
      : isNorth
        ? 'rgb(153 218 238 / 0.12)'
        : isDarkSheet
          ? 'rgb(255 255 255 / 0.08)'
          : 'rgb(38 32 20 / 0.09)',
    panelBg: isHazel ? '#17130d' : isNorth ? '#0b161b' : isDarkSheet ? '#121214' : '#fcfbf8',
    fieldBg: isHazel ? '#211c13' : isNorth ? '#112228' : isDarkSheet ? '#1c1d20' : '#f2efe9',
    canvasBg: isHazel ? '#1a1610' : isNorth ? '#0e1b20' : isDarkSheet ? '#161719' : '#f5f2eb',
    cardBg: isHazel ? '#231e15' : isNorth ? '#13242b' : isDarkSheet ? '#1e2024' : '#ffffff',
    accentBg: isHazel ? '#0f4f78' : isNorth ? '#15404d' : '#0f4f78',
    accentFg: isHazel ? '#67c6ff' : isNorth ? '#c8f0fc' : '#f6f9fc',
    guideColor: isHazel ? '#67c6ff' : isNorth ? '#99daee' : '#0f4f78',
    pinColor: isHazel ? '#f09e65' : '#b55014',
    pinFg: isHazel ? '#16140f' : '#ffffff'
  }
}
