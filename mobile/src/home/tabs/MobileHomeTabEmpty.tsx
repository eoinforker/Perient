import type { LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'
import { MobileStateView } from '../../components/feedback/MobileStateView'
import { BrandBracket } from '../../components/icons/BrandBracket'
import { CerudenLogo } from '../../components/icons/CerudenLogo'
import { spacing } from '../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../theme/themed-styles'
import { useMobileColors } from '../../theme/use-mobile-color-scheme'

const BRACKET_HEIGHT = 44

/** A Home tab with nothing to list: its glyph between the brand's brackets, a title and a line. */
export function MobileHomeTabEmpty(props: {
  /** Omitted, the fox itself sits between the brackets. */
  icon?: LucideIcon
  title: string
  message?: string
  action?: { label: string; onPress: () => void }
  /** Centres in the space it is given, for a tab with nothing else on it but a foot. */
  centred?: boolean
}) {
  const styles = useThemedStyles(stylesSheet)
  const colors = useMobileColors()
  const Icon = props.icon
  return (
    <View style={props.centred ? styles.centred : styles.top}>
      <MobileStateView
        iconElement={
          <View style={styles.mark}>
            <BrandBracket side="left" height={BRACKET_HEIGHT} />
            {Icon ? (
              <Icon size={26} color={colors.textSecondary} strokeWidth={1.75} />
            ) : (
              <CerudenLogo size={38} />
            )}
            <BrandBracket side="right" height={BRACKET_HEIGHT} />
          </View>
        }
        title={props.title}
        message={props.message}
        action={props.action}
      />
    </View>
  )
}

const stylesSheet = themedStyleSheet(() => ({
  centred: { flex: 1 },
  mark: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  // In a scrolling list the state sits a little below the bar rather than mid-screen.
  top: { marginTop: spacing.xxl }
}))
