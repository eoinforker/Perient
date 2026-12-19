import type { TextStyle } from 'react-native'
import { codeFontFamily } from './mobile-code-font'

// Desktop's main.css tokens per scheme; keep mobile on these instead of introducing inline colors.

export type MobileColorScheme = 'light' | 'dark'

const darkColors = {
  // Perient Hazel — velvet warm obsidian surfaces with whisper-quiet hairlines.
  bgBase: '#12100c',
  bgPanel: '#181510',
  bgRaised: '#231e16',
  borderSubtle: 'rgba(255, 243, 214, 0.075)',
  // Hairlines between rows; borderSubtle stays for card edges.
  separator: 'rgba(255, 243, 214, 0.08)',
  editorSurface: '#15120d',
  // Sheets sit a step above the screen, their groups a step above the sheet.
  sheetSurface: '#1a1711',
  sheetGroup: '#1c1913',
  // A page of grouped rows (Settings): the screen's own warm obsidian ground in dark.
  groupedPage: '#12100c',
  // A translucent neutral that reads on any surface: off switches, and chips or picked segments on a sheet group.
  translucentFill: 'rgba(216, 204, 180, 0.16)',
  // --chat-composer-surface painted over --chat-canvas, and --chat-composer-border.
  composerSurface: '#1c1913',
  composerBorder: 'rgba(255, 243, 214, 0.10)',
  composerControl: '#272219',
  // A floating card's hairline edge (the answer card), a step stronger than the composer's.
  floatingCardBorder: 'rgba(255, 243, 214, 0.18)',
  // The approval card: a surface clearly off the chat, an inset for the command, filled answer rows,
  // its quieter text, and a Deny label that keeps 4.5:1 on the row fill.
  answerCardSurface: '#282218',
  answerCardBorder: '#4e4332',
  answerCardInset: '#1a1711',
  answerCardRow: '#352d20',
  answerCardTextSecondary: '#d8ceb9',
  answerCardDestructiveText: '#ff8c8c',
  // An unfilled choice's edge on a card, 3:1 against it (WCAG 1.4.11), and the faint fill of the picked one.
  choiceBorder: 'rgba(255, 243, 214, 0.34)',
  choiceSelectedFill: 'rgba(176, 255, 79, 0.1)',
  // A small filled pill on a card (a queued row's Steer): light needs more than bgRaised to read on white.
  cardPillFill: '#272219',
  // A text field's edge, 3:1 on the screen, a sheet and a sheet group (WCAG 1.4.11).
  inputBorder: '#867c6a',
  skillToken: '#8ab4f8',
  skillTokenSurface: 'rgba(59, 130, 246, 0.2)',
  // Your own message: --chat-user-surface and --chat-user-border over --chat-canvas, text in --chat-foreground-strong.
  chatUserSurface: '#221e16',
  chatUserBorder: 'rgba(255, 243, 214, 0.08)',
  chatForegroundStrong: '#f6f1e6',
  // --chat-canvas: the chat's one ground, under its header, tabs, transcript and composer.
  chatCanvas: '#12100c',
  // A box inside a chat or rendered Markdown: lifted above chatCanvas to bgRaised.
  chatPanel: '#1f1b14',

  // --foreground, --muted-foreground, --chat-foreground-faint
  textPrimary: '#f6f1e6',
  textSecondary: '#b4a994',
  // 4.5:1 on sheetGroup, bgRaised and chatPanel.
  textMuted: '#998f7c',

  // --primary: the filled primary-action surface.
  surfaceBright: '#f3e9d2',
  // A list screen's floating create (+) button: Perient forest + chartreuse (10.88:1).
  createActionFill: '#0c3554',
  onCreateActionFill: '#7cd0ff',

  accentBlue: '#3276f2',
  // White text preserves contrast on saturated accent fills.
  onAccent: '#ffffff',

  // --status-success, --status-warning, --destructive
  statusGreen: '#67c6ff',
  statusAmber: '#eab308',
  // Amber as words: the fill colour is under 4.5:1 on white.
  statusAmberText: '#eab308',
  // Desktop's --agent-working and done dot in Perient Hazel chartreuse.
  agentWorking: '#67c6ff',
  agentWorkingTrack: 'rgba(176, 255, 79, 0.22)',
  agentDone: '#67c6ff',
  // Desktop's --agent-question: something waits on the owner (an item that needs you).
  agentQuestion: '#f09e65',
  // Desktop's --agent-question-text and bg-agent-question/12: the Needs you tag's words and fill.
  agentQuestionText: '#f6b586',
  agentQuestionTint: 'rgba(240, 158, 101, 0.14)',
  // Text on an agentQuestion fill (a count badge): 4.5:1 in both schemes.
  onAgentQuestion: '#17130b',
  statusRed: '#ff6568',
  // Desktop's --destructive-foreground: dark ink on the light-red dark fill.
  onStatusRed: '#450a0a',
  // Match Perient's forest CTA fill and warm off-white ink.
  mergeGreen: '#13683f',
  onMergeGreen: '#f6f9fc',
  // Desktop's merged-PR purple (`dark:text-purple-300`).
  statusPurple: '#d8b4fe',
  gitDecorationAdded: '#81b88b',
  gitDecorationDeleted: '#c74e39',
  gitDecorationModified: '#e2c08d',
  // GitHub's (Primer) diff colours, Kelvin's choice for every phone diff: row ground, line-number cell over it,
  // the +/− sign, unchanged line numbers, and the blue "unchanged lines" fold band.
  diffAddedBg: 'rgba(46, 160, 67, 0.15)',
  diffDeletedBg: 'rgba(248, 81, 73, 0.13)',
  diffAddedGutter: 'rgba(63, 185, 80, 0.3)',
  diffDeletedGutter: 'rgba(248, 81, 73, 0.3)',
  diffAddedSign: '#3fb950',
  diffDeletedSign: '#f85149',
  diffLineNumber: '#6e7681',
  diffFoldBg: 'rgba(56, 139, 253, 0.1)',
  diffFoldGutter: 'rgba(56, 139, 253, 0.22)',
  diffFoldText: '#4493f8',
  // Desktop's `--chat-diff-*`: decoration mixed toward foreground for tinted rows.
  chatDiffAdded: '#a5ccac',
  chatDiffRemoved: '#d68273',

  // GitHub's Primer dark syntax palette (prettylights); type is its built-in orange, tag covers keys and tag names.
  syntaxComment: '#8b949e',
  syntaxKeyword: '#ff7b72',
  syntaxString: '#a5d6ff',
  syntaxNumber: '#79c0ff',
  syntaxType: '#ffa657',
  syntaxFunction: '#d2a8ff',
  syntaxVariable: '#ffa657',
  syntaxMeta: '#79c0ff',
  syntaxTag: '#7ee787',

  // Terminal WebView background (Tokyonight) — separate from app chrome
  terminalBg: '#1a1b26'
}

export type MobilePalette = { readonly [K in keyof typeof darkColors]: string }

const lightColors: MobilePalette = {
  // Perient Daylight — luminous warm alabaster surfaces with whisper-quiet hairlines.
  bgBase: '#fbfaf7',
  bgPanel: '#f4f1ea',
  bgRaised: '#eeebe3',
  borderSubtle: 'rgba(28, 24, 18, 0.065)',
  separator: 'rgba(28, 24, 18, 0.075)',
  editorSurface: '#fdfcfa',
  // Light inverts it: airy warm alabaster under crisp white floating groups, as Craft & iOS do.
  sheetSurface: '#f6f4ef',
  sheetGroup: '#ffffff',
  // Airy alabaster ground under clean white groups.
  groupedPage: '#f6f4ef',
  translucentFill: 'rgba(28, 24, 18, 0.075)',
  composerSurface: '#ffffff',
  composerBorder: 'rgba(28, 24, 18, 0.085)',
  composerControl: '#f2efe8',
  floatingCardBorder: 'rgba(28, 24, 18, 0.09)',
  answerCardSurface: '#ffffff',
  answerCardBorder: 'rgba(28, 24, 18, 0.16)',
  answerCardInset: '#f6f4ef',
  answerCardRow: '#edeae2',
  answerCardTextSecondary: '#3f3a31',
  answerCardDestructiveText: '#a3261d',
  choiceBorder: 'rgba(28, 24, 18, 0.36)',
  choiceSelectedFill: 'rgba(19, 104, 63, 0.08)',
  cardPillFill: 'rgba(28, 24, 18, 0.075)',
  // Keeps 3:1+ non-text contrast against white and warm linen surfaces.
  inputBorder: '#7c7465',
  skillToken: '#1d4ed8',
  skillTokenSurface: 'rgba(59, 130, 246, 0.12)',
  chatUserSurface: '#f3f0e9',
  chatUserBorder: 'rgba(28, 24, 18, 0.06)',
  chatForegroundStrong: '#161410',
  chatCanvas: '#fbfaf7',
  chatPanel: '#f4f1ea',

  textPrimary: '#161410',
  textSecondary: '#4d473d',
  textMuted: '#686155',

  surfaceBright: '#0f4f78',
  createActionFill: '#0f4f78',
  onCreateActionFill: '#f6f9fc',

  accentBlue: '#225be3',
  onAccent: '#ffffff',

  statusGreen: '#13683f',
  statusAmber: '#ca8a04',
  statusAmberText: '#a16207',
  agentWorking: '#13683f',
  agentWorkingTrack: 'rgba(19, 104, 63, 0.2)',
  agentDone: '#13683f',
  agentQuestion: '#b84f14',
  agentQuestionText: '#964210',
  agentQuestionTint: 'rgba(194, 91, 28, 0.12)',
  onAgentQuestion: '#ffffff',
  statusRed: '#e40014',
  onStatusRed: '#ffffff',
  mergeGreen: '#13683f',
  onMergeGreen: '#f6f9fc',
  statusPurple: '#9333ea',
  gitDecorationAdded: '#587c0c',
  gitDecorationDeleted: '#ad0707',
  gitDecorationModified: '#895503',
  diffAddedBg: '#dafbe1',
  diffDeletedBg: '#ffebe9',
  diffAddedGutter: '#aceebb',
  diffDeletedGutter: '#ffcecb',
  diffAddedSign: '#1a7f37',
  diffDeletedSign: '#cf222e',
  diffLineNumber: '#6e7781',
  diffFoldBg: '#ddf4ff',
  diffFoldGutter: 'rgba(84, 174, 255, 0.4)',
  diffFoldText: '#0969da',
  chatDiffAdded: '#415a0b',
  chatDiffRemoved: '#7c0808',

  // GitHub's Primer light syntax palette (prettylights).
  syntaxComment: '#59636e',
  syntaxKeyword: '#cf222e',
  syntaxString: '#0a3069',
  syntaxNumber: '#0550ae',
  syntaxType: '#953800',
  syntaxFunction: '#8250df',
  syntaxVariable: '#953800',
  syntaxMeta: '#0550ae',
  syntaxTag: '#116329',

  terminalBg: '#1a1b26'
}

const palettes: Record<MobileColorScheme, MobilePalette> = { dark: darkColors, light: lightColors }

export function paletteForScheme(scheme: MobileColorScheme): MobilePalette {
  return palettes[scheme]
}

let currentScheme: MobileColorScheme = 'dark'
const schemeListeners = new Set<() => void>()

export function getMobileColorScheme(): MobileColorScheme {
  return currentScheme
}

// For event handlers and effects; render code reads useMobileColors() so React Compiler sees the dependency.
export function getMobilePalette(): MobilePalette {
  return palettes[currentScheme]
}

export function applyMobileColorScheme(scheme: MobileColorScheme): void {
  if (scheme === currentScheme) {
    return
  }
  currentScheme = scheme
  for (const listener of schemeListeners) {
    listener()
  }
}

export function subscribeMobileColorScheme(listener: () => void): () => void {
  schemeListeners.add(listener)
  return () => {
    schemeListeners.delete(listener)
  }
}

export const spacing = {
  /** Between quiet lines that read as one list (item lines in a chat). */
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  xsm: 6,
  lg: 16,
  lgx: 20,
  xl: 24,
  xxl: 32
} as const

// Pages and grouped lists share one left edge: text in a group sits at groupInset + the row's padding.
export const layout = {
  screenInset: spacing.lg,
  groupInset: spacing.lg
} as const

// Three shape types: one radius for what you tap, one for what holds content, and concentric nesting.
export const radii = {
  /** Everything you tap: buttons, icon buttons, text fields, pickers, segmented controls, key caps. */
  control: 12,
  /** Labels and round buttons: badges, chips, status pills, dots, avatars, and the composer's own buttons. */
  pill: 999,
  /** Everything that holds content: cards, groups, sheets, banners, code boxes, multi-line boxes, menus. */
  surface: 20,
  /** Layers floating over content: the composer box and dialogs. */
  floating: 26,
  /** Square icon tiles. */
  tile: 11,
  /** Inline code, check squares and tiny icons. */
  mark: 4
} as const

/** A shape inside another keeps its curve parallel to the parent's: the parent radius minus the gap between them. */
export function concentricRadius(parentRadius: number, inset: number): number {
  return Math.max(radii.mark, parentRadius - inset)
}

// One size, leading and weight per text role; colour stays at the call site. rowTitle's weight comes from the row.
export const type = {
  pageTitle: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.45 },
  homeTabTitle: { fontSize: 27, lineHeight: 32, fontWeight: '700', letterSpacing: -0.55 },
  detailTitle: { fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.25 },
  navTitle: { fontSize: 17, lineHeight: 21, fontWeight: '600', letterSpacing: -0.2 },
  navSubtitle: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
  /** Done takes fontWeight 600. */
  navAction: { fontSize: 17, lineHeight: 21, fontWeight: '400' },
  sectionHeader: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  sectionHeaderProminent: { fontSize: 17, lineHeight: 23, fontWeight: '600', letterSpacing: -0.2 },
  rowTitle: { fontSize: 16, lineHeight: 21, letterSpacing: -0.15 },
  rowSubtitle: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  rowValue: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  meta: { fontSize: 13, lineHeight: 17, fontWeight: '400', fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, lineHeight: 23, fontWeight: '400' },
  chatBody: { fontSize: 16.5, lineHeight: 25, fontWeight: '400' },
  /** Update, mail, tool and working rows in a chat. */
  chatRow: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  chatMeta: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  /** Chat Markdown headings; `##` is detailTitle. */
  chatHeading1: { fontSize: 21, lineHeight: 27, fontWeight: '600', letterSpacing: -0.2 },
  chatHeading3: { fontSize: 17, lineHeight: 23, fontWeight: '600' },
  /** Who spoke, on a turn's header line; the status beside it is chatMeta. */
  chatAuthor: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  footnote: { fontSize: 14, lineHeight: 19, fontWeight: '400' },
  badge: { fontSize: 11, lineHeight: 13, fontWeight: '600', letterSpacing: 0.1 },
  tabLabel: { fontSize: 11, lineHeight: 13, fontWeight: '500' },
  button: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  buttonCompact: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  /** Placeholders take the same role. */
  field: { fontSize: 17, lineHeight: 23, fontWeight: '400' },
  code: { fontSize: 15, lineHeight: 21, fontFamily: codeFontFamily },
  codeDense: { fontSize: 13, lineHeight: 19, fontFamily: codeFontFamily },
  emptyTitle: { fontSize: 18, lineHeight: 23, fontWeight: '600', letterSpacing: -0.2 },
  emptyBody: { fontSize: 16, lineHeight: 21, fontWeight: '400' }
} as const satisfies Record<string, TextStyle>

/** @deprecated use type.* */
export const typography = {
  titleSize: 19,
  bodySize: 15,
  metaSize: 13,
  monoFamily: codeFontFamily
} as const

// One press and one disabled look for every control; fills on press use colors.translucentFill.
export const feedback = {
  pressedOpacity: 0.7,
  disabledOpacity: 0.4
} as const

/** The pressed look for a button: `style={({ pressed }) => [styles.button, pressed && pressedStyle]}`. */
export const pressedStyle = { opacity: feedback.pressedOpacity } as const
