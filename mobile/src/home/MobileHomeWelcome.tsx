import { Clipboard, ScanQrCode, Settings } from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CerudenLogo } from '../components/icons/CerudenLogo'
import { SheetPrimaryButton } from '../components/sheets/SheetPrimaryButton'
import { SheetSecondaryButton } from '../components/sheets/SheetSecondaryButton'
import { TextInputModal } from '../components/sheets/TextInputModal'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { useResponsiveLayout } from '../layout/responsive-layout'
import { spacing, type } from '../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../theme/themed-styles'
import { useMobileColors } from '../theme/use-mobile-color-scheme'
import { MobileHomeAppMoveBanner } from './MobileHomeAppMoveBanner'

const SITE = 'ceruden.com'
const CREATURES = [
  require('../../assets/bot-mascots/B1.webp'),
  require('../../assets/bot-mascots/A1.webp'),
  require('../../assets/bot-mascots/D1.webp')
]

/** The whole phone until a computer is paired: what the app is for, and the two ways to pair one. */
export function MobileHomeWelcome(props: {
  onScanCode: () => void
  onPasteCode: (code: string) => void
}) {
  const t = useMobileTranslation()
  const router = useRouter()
  const colors = useMobileColors()
  const styles = useThemedStyles(stylesSheet)
  const { contentMaxWidth } = useResponsiveLayout()
  const [pasting, setPasting] = useState(false)
  return (
    <View style={styles.page}>
      <SafeAreaView style={styles.fill}>
        <View style={styles.bar}>
          <CerudenLogo size={30} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.settings', 'Settings')}
            hitSlop={12}
            onPress={() => router.push('/settings')}
          >
            <Settings size={22} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        </View>
        {/* Scrolls because a phone in landscape is shorter than the welcome. */}
        <ScrollView
          contentContainerStyle={[styles.content, { maxWidth: Math.min(contentMaxWidth, 520) }]}
        >
          <MobileHomeAppMoveBanner />
          <View style={styles.creatures}>
            {CREATURES.map((source, index) => (
              <Image
                key={index}
                source={source}
                style={[styles.creature, index === 1 && styles.middleCreature]}
                accessible={false}
              />
            ))}
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {t('home.welcome.title', 'Your agents, within reach')}
          </Text>
          <Text style={styles.body}>
            {t(
              'home.welcome.body',
              'See what they’re working on, answer their questions and approve changes from your phone.'
            )}
          </Text>
          <View style={styles.steps}>
            <Text style={styles.step}>
              {t(
                'home.welcome.openOnComputer',
                'On your computer, open Ceruden, then Settings → Mobile. Scan the code you see there.'
              )}
            </Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={10}
              onPress={() => void Linking.openURL(`https://${SITE}`).catch(() => {})}
            >
              <Text style={styles.link}>
                {t('home.welcome.getDesktop', 'No desktop app yet? Get it at {{site}}', {
                  site: SITE
                })}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
        <View style={[styles.foot, { maxWidth: Math.min(contentMaxWidth, 520) }]}>
          <SheetPrimaryButton
            icon={ScanQrCode}
            label={t('app.pairScan.scanCode', 'Scan code')}
            onPress={props.onScanCode}
          />
          <SheetSecondaryButton
            icon={Clipboard}
            label={t('app.pairScan.pasteCode', 'Paste code')}
            onPress={() => setPasting(true)}
          />
        </View>
      </SafeAreaView>
      <TextInputModal
        visible={pasting}
        title={t('app.pairScan.pasteCodeTitle', 'Paste pairing code')}
        message={t(
          'app.pairScan.pasteCodeMessage',
          'Copy the code shown under the QR on your computer.'
        )}
        placeholder={t(
          'app.pairScan.pasteCodePlaceholder',
          'ceruden://pair?code=... or paste the code'
        )}
        onSubmit={(code) => {
          setPasting(false)
          props.onPasteCode(code)
        }}
        onCancel={() => setPasting(false)}
      />
    </View>
  )
}

const stylesSheet = themedStyleSheet((colors) => ({
  page: { flex: 1, backgroundColor: colors.groupedPage },
  title: { ...type.homeTabTitle, color: colors.textPrimary },
  fill: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md
  },
  content: {
    flexGrow: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'flex-end',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl
  },
  creatures: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: spacing.sm },
  creature: {
    width: 64,
    height: 64,
    borderRadius: 20,
    marginRight: -spacing.sm,
    borderWidth: 3,
    borderColor: colors.groupedPage,
    backgroundColor: colors.sheetGroup
  },
  middleCreature: { width: 80, height: 80, borderRadius: 24, zIndex: 1 },
  body: { ...type.body, color: colors.textSecondary },
  steps: {
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.lg,
    borderRadius: 18,
    backgroundColor: colors.sheetGroup
  },
  step: { ...type.body, color: colors.textPrimary },
  link: { ...type.body, color: colors.accentBlue },
  foot: {
    width: '100%',
    alignSelf: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg
  }
}))
