import type { CanvasBoardState } from './canvas-types'

export type VariationLayoutKind = 'split' | 'centered' | 'bento' | 'minimal'

export const DEFAULT_ARTBOARD_CSS = [
  ':root { color-scheme: light dark; font-family: system-ui, -apple-system, sans-serif; }',
  'body { margin: 0; padding: 32px; background: Canvas; color: CanvasText; }',
  '.hero { display: grid; gap: 16px; max-width: 680px; }',
  '.eyebrow { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; opacity: 0.7; }',
  '.headline { margin: 0; font-size: 32px; line-height: 1.1; font-weight: 700; }',
  '.copy { margin: 0; font-size: 15px; line-height: 1.5; opacity: 0.85; }',
  '.actions { display: flex; gap: 10px; flex-wrap: wrap; }',
  '.btn { padding: 10px 16px; border-radius: 8px; border: 1px solid currentColor; font-weight: 600; font-size: 13px; }'
].join('\n')

export const CANVAS_DIRECTION_PRESETS: readonly {
  name: string
  tag: string
  layout: VariationLayoutKind
}[] = [
  { name: 'Editorial Split', tag: 'A · Split', layout: 'split' },
  { name: 'Bold Centered', tag: 'B · Centered', layout: 'centered' },
  { name: 'Bento Proof', tag: 'C · Bento', layout: 'bento' },
  { name: 'Quiet Minimal', tag: 'D · Minimal', layout: 'minimal' }
]

function escapeHtmlText(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Build clean-room HTML and CSS for a Blank Canvas ideation direction. */
export function buildVariationMarkup(
  prompt: string,
  directionName: string,
  layoutKind: VariationLayoutKind
): { html: string; css: string } {
  const safePrompt = escapeHtmlText(prompt.trim() || 'Ceruden workspace')
  const safeDir = escapeHtmlText(directionName)
  const layoutCss =
    layoutKind === 'centered'
      ? '.hero { margin: 24px auto; text-align: center; justify-items: center; }'
      : layoutKind === 'split'
        ? '.hero { grid-template-columns: 1.2fr 0.8fr; align-items: center; max-width: 100%; }'
        : layoutKind === 'bento'
          ? '.bento { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; } .tile { border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 10px; padding: 14px; }'
          : '.hero { gap: 22px; padding-top: 24px; border-top: 2px solid currentColor; }'

  const extra =
    layoutKind === 'split'
      ? '<div style="border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:12px;padding:20px;"><strong>Live Preview Surface</strong><p class="copy">Visual proof & interactive states.</p></div>'
      : layoutKind === 'bento'
        ? '<div class="bento"><div class="tile"><strong>Fast setup</strong><p class="copy">Zero folder ceremony.</p></div><div class="tile"><strong>One-click Vite</strong><p class="copy">Promote when ready.</p></div></div>'
        : ''

  const html = [
    '<section class="hero">',
    '  <div>',
    `    <div class="eyebrow">${safeDir}</div>`,
    `    <h1 class="headline">${safePrompt}</h1>`,
    '    <p class="copy">Interactive HTML/Tailwind artboard crafted on the Ceruden Blank Canvas.</p>',
    '    <div class="actions"><span class="btn">Primary CTA</span><span class="btn">Explore</span></div>',
    '  </div>',
    extra,
    '</section>'
  ]
    .filter(Boolean)
    .join('\n')

  return { html, css: `${DEFAULT_ARTBOARD_CSS}\n${layoutCss}` }
}

export type VariationGridOps = {
  createArtboard: (
    board: CanvasBoardState,
    input: {
      title: string
      html?: string
      css?: string
      width?: number
      height?: number
      x?: number
      y?: number
      variantTag?: string
      id?: string
      now?: number
    }
  ) => CanvasBoardState
  groupArtboardsIntoSection: (
    board: CanvasBoardState,
    input: { title: string; artboardIds: readonly string[]; tone?: 'accent'; now?: number }
  ) => CanvasBoardState
  nextArtboardId: () => string
}

/** Generate a 2x2 variation grid of live HTML/CSS artboards inside a named section. */
export function buildVariationGridOnBoard(
  board: CanvasBoardState,
  input: {
    prompt: string
    count?: number
    sectionTitle?: string
    baseWidth?: number
    baseHeight?: number
    now?: number
  },
  ops: VariationGridOps
): CanvasBoardState {
  const now = input.now ?? Date.now()
  const count = Math.max(2, Math.min(4, Math.round(input.count ?? 4)))
  const width = Math.max(240, Math.round(input.baseWidth ?? 560))
  const height = Math.max(180, Math.round(input.baseHeight ?? 360))
  const originY = board.artboards.reduce((acc, ab) => Math.max(acc, ab.y + ab.height + 96), 60)

  let next = board
  const createdIds: string[] = []
  for (let i = 0; i < count; i += 1) {
    const preset = CANVAS_DIRECTION_PRESETS[i % CANVAS_DIRECTION_PRESETS.length]
    const { html, css } = buildVariationMarkup(input.prompt, preset.name, preset.layout)
    const id = ops.nextArtboardId()
    createdIds.push(id)
    next = ops.createArtboard(next, {
      id,
      title: `${preset.name} (${i + 1})`,
      variantTag: preset.tag,
      html,
      css,
      width,
      height,
      x: 48 + (i % 2) * (width + 48),
      y: originY + Math.floor(i / 2) * (height + 56),
      now
    })
  }
  return ops.groupArtboardsIntoSection(next, {
    title:
      input.sectionTitle?.trim() || `${count} Directions — ${input.prompt.trim() || 'Exploration'}`,
    artboardIds: createdIds,
    tone: 'accent',
    now
  })
}
