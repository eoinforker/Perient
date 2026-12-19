// Adapted from can1357/oh-my-pi (MIT, see resources/licenses/oh-my-pi/LICENSE)
// and Perient/Voveo design, hygiene, and open-weight runner modules.

export { auditVoveoDtcgTokens } from './design/dtcg-audit'
export { extractWorkspaceDtcgTokens } from './design/dtcg-extract'
export {
  evaluateVoveoDesignJury,
  VOVEO_JURY_THRESHOLD,
  type VoveoJuryLaneScore,
  type VoveoJuryVerdict
} from './design/jury'
export {
  clampVoveoElementPayload,
  sanitizeVoveoUrl,
  scrubVoveoText,
  sliceSurrogateSafe,
  type VoveoClampedElement
} from './design/privacy-scrub'
export {
  compareVoveoDesignScans,
  formatVoveoDesignDiffMarkdown,
  formatVoveoDesignScanMarkdown,
  loadVoveoScanBaseline,
  saveVoveoScanBaseline,
  voveoBaselinePath
} from './design/scan-baseline'
export {
  findVoveoDesignSkill,
  renderVoveoDesignSkillPrompt,
  VOVEO_DESIGN_SKILLS,
  type VoveoDesignSkill,
  type VoveoDesignSkillStage
} from './design/skills-registry'
export {
  createDefaultDesignState,
  DEFAULT_VOVEO_STAGE_URL,
  formatVoveoAnnotationsMarkdown,
  loadVoveoDesignState,
  mutateVoveoDesignState,
  saveVoveoDesignState,
  voveoStatePath,
  type VoveoDesignAnnotation,
  type VoveoDesignMarkupShape,
  type VoveoGuide,
  type VoveoWorkspaceDesignState
} from './design/state-store'
export type {
  VoveoContrastPair,
  VoveoDtcgAuditReport,
  VoveoDtcgContrastCheck,
  VoveoDtcgExtractionResult,
  VoveoDtcgIssue,
  VoveoWcagContrastResult
} from './design/token-types'
export {
  checkWcagContrast,
  computeWcagContrastRatio,
  suggestAccessibleColor
} from './design/wcag-contrast'
export { scanWorkspaceDesignSignals } from './design/workspace-scan'
export type {
  VoveoDesignScanDiff,
  VoveoWorkspaceDesignScan,
  VoveoWorkspaceFinding,
  VoveoWorkspaceFindingKind
} from './design/workspace-scan-types'
