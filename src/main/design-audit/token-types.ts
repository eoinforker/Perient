// Adapted from can1357/oh-my-pi (MIT, see resources/licenses/oh-my-pi/LICENSE)
// and Perient/Voveo design, hygiene, and open-weight runner modules.

export type VoveoContrastPair = {
  readonly foreground: string
  readonly background: string
  readonly minRatio?: number
  readonly label?: string
}

export type VoveoWcagContrastResult = {
  readonly foreground: string
  readonly background: string
  readonly ratio: number
  readonly aaNormal: boolean
  readonly aaLarge: boolean
  readonly aaaNormal: boolean
  readonly aaaLarge: boolean
  readonly suggestedFg?: string
}

export type VoveoDtcgIssue = {
  readonly severity: 'error' | 'warning'
  readonly code:
    | 'invalid_hex'
    | 'broken_alias'
    | 'alias_cycle'
    | 'contrast_fail'
    | 'duplicate_value'
  readonly path: string
  readonly message: string
}

export type VoveoDtcgContrastCheck = {
  readonly label: string
  readonly foreground: string
  readonly background: string
  readonly ratio: number
  readonly pass: boolean
  readonly aaLarge?: boolean
  readonly aaaNormal?: boolean
  readonly suggestedFg?: string
  readonly inferred?: boolean
}

export type VoveoDtcgAuditReport = {
  readonly tokenCount: number
  readonly valid: boolean
  readonly issues: VoveoDtcgIssue[]
  readonly contrastChecks: VoveoDtcgContrastCheck[]
}

export type VoveoDtcgExtractionResult = {
  readonly document: Record<string, unknown>
  readonly tokenCount: number
  readonly scannedFiles: number
  readonly sourceFiles: string[]
  readonly groups: {
    readonly color: number
    readonly spacing: number
    readonly radius: number
    readonly fontSize: number
    readonly fontFamily: number
    readonly shadow: number
  }
}
