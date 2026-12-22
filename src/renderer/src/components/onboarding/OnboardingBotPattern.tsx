import type { OnboardingHelper } from './onboarding-first-tasks'

/** Fixed size, measured from the bottom centre, so it lines up with the bot at any window size. */
const SIZE = 2000
const HALF = SIZE / 2

function steps(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index)
}

/** Rings spreading out from the magnifying glass. */
function Rings(): React.JSX.Element {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={46}>
      {steps(20).map((ring) => (
        <circle key={ring} cx={76} cy={-172} r={130 + ring * 98} />
      ))}
    </g>
  )
}

const CODE_WIDTH = 720
/** Each row: how far in it starts, then its words; 'open' and 'close' are brackets. */
const CODE_ROWS: readonly (readonly [number, ...(number | 'open' | 'close')[]])[] = [
  [0, 'open', 190, 110, 'close'],
  [1, 240, 70, 130],
  [1, 'open', 120, 210, 'close'],
  [2, 90, 260],
  [2, 200, 60, 100],
  [1, 'open', 150, 'close', 90],
  [0, 'open', 110, 260, 'close']
]

/** Lines of code, opened and closed by the brackets the Ceruden mark is made of. */
function CodeLines(): React.JSX.Element {
  const line = steps(24).flatMap((row) =>
    steps(4).map((column) => {
      const [indent, ...words] = CODE_ROWS[(row + column * 3) % CODE_ROWS.length]
      const start = -HALF - 80 + column * CODE_WIDTH + indent * 80
      let x = start
      return words
        .map((word) => {
          const from = x
          x += (typeof word === 'number' ? word : 26) + 66
          const y = -44 - row * 88
          return word === 'open'
            ? `M${from + 26} ${y - 26}l-26 26l26 26`
            : word === 'close'
              ? `M${from} ${y - 26}l26 26l-26 26`
              : `M${from} ${y}h${word}`
        })
        .join('')
    })
  )
  return (
    <path
      d={line.join('')}
      fill="none"
      stroke="currentColor"
      strokeWidth={34}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}

const TILE = 122
const SHAPES = [
  'M0 -52a52 52 0 1 1 0 104a52 52 0 1 1 0 -104z',
  'M-52 52v-104a104 104 0 0 1 104 104z',
  'M-34 -52h68a18 18 0 0 1 18 18v68a18 18 0 0 1 -18 18h-68a18 18 0 0 1 -18 -18v-68a18 18 0 0 1 18 -18z',
  'M-52 26a52 52 0 0 1 104 0z',
  'M52 -52v104a104 104 0 0 1 -104 -104z',
  'M0 -50l56 100h-112z',
  'M-52 -44h104v36h-104zM-52 10h64v36h-64z'
]

/** A page's worth of layout blocks. */
function LayoutShapes(): React.JSX.Element {
  return (
    <g fill="currentColor">
      {steps(17).flatMap((row) =>
        steps(17).map((column) => (
          <path
            key={`${row}:${column}`}
            d={SHAPES[(row * 3 + column * 2) % SHAPES.length]}
            transform={`translate(${(column - 8) * TILE} ${-TILE / 2 - row * TILE})`}
          />
        ))
      )}
    </g>
  )
}

/** Lily pads, each with a ripple around it. */
function LilyPads(): React.JSX.Element {
  return (
    <g>
      {steps(11).flatMap((row) =>
        steps(9).map((column) => {
          const seed = row * 5 + column * 3
          const scale = [0.92, 0.6, 0.78, 0.5][seed % 4]
          const x = (column - 4) * 224 + (row % 2) * 112 + ((seed % 3) - 1) * 18
          return (
            <g
              key={`${row}:${column}`}
              transform={`translate(${x} ${-70 - row * 178}) rotate(${(seed * 67) % 360}) scale(${scale})`}
            >
              <path d="M14 0L88 -17A90 90 0 1 0 88 17Z" fill="currentColor" />
              <path
                d="M113 -26A116 116 0 1 0 113 26"
                fill="none"
                stroke="currentColor"
                strokeWidth={10}
                strokeLinecap="round"
              />
            </g>
          )
        })
      )}
    </g>
  )
}

const PATTERNS: Partial<Record<OnboardingHelper, () => React.JSX.Element>> = {
  'bug-investigation': Rings,
  'pr-review': CodeLines,
  'design-review': LayoutShapes,
  'dependency-updates': LilyPads
}

/** The bot's work, drawn large behind it in a deeper shade of its own colour. */
export function OnboardingBotPattern({
  helper,
  color
}: {
  helper: OnboardingHelper
  color: string
}): React.JSX.Element | null {
  const Pattern = PATTERNS[helper]
  return Pattern ? (
    <svg
      aria-hidden
      width={SIZE}
      height={SIZE}
      viewBox={`${-HALF} ${-SIZE} ${SIZE} ${SIZE}`}
      className="absolute bottom-0 left-1/2 max-w-none -translate-x-1/2"
      style={{ color: `oklch(from ${color} calc(l - 0.06) calc(c * 1.4) h)` }}
    >
      <Pattern />
    </svg>
  ) : null
}
