// Adapted from can1357/oh-my-pi (MIT, see resources/licenses/oh-my-pi/LICENSE)
// and Perient/Voveo design, hygiene, and open-weight runner modules.

export { auditVoveoDtcgTokens } from './dtcg-audit'
export { extractWorkspaceDtcgTokens } from './dtcg-extract'
export {
  evaluateVoveoDesignJury,
  VOVEO_JURY_THRESHOLD,
  type VoveoJuryLaneScore,
  type VoveoJuryVerdict
} from './jury'
export {
  clampVoveoElementPayload,
  sanitizeVoveoUrl,
  scrubVoveoText,
  sliceSurrogateSafe,
  type VoveoClampedElement
} from './privacy-scrub'
export {
  compareVoveoDesignScans,
  formatVoveoDesignDiffMarkdown,
  formatVoveoDesignScanMarkdown,
  loadVoveoScanBaseline,
  saveVoveoScanBaseline,
  voveoBaselinePath
} from './scan-baseline'
export {
  findVoveoDesignSkill,
  renderVoveoDesignSkillPrompt,
  VOVEO_DESIGN_SKILLS,
  type VoveoDesignSkill,
  type VoveoDesignSkillStage
} from './skills-registry'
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
} from './state-store'
export type {
  VoveoContrastPair,
  VoveoDtcgAuditReport,
  VoveoDtcgContrastCheck,
  VoveoDtcgExtractionResult,
  VoveoDtcgIssue,
  VoveoWcagContrastResult
} from './token-types'
export {
  checkWcagContrast,
  computeWcagContrastRatio,
  suggestAccessibleColor
} from './wcag-contrast'
export { scanWorkspaceDesignSignals } from './workspace-scan'
export type {
  VoveoDesignScanDiff,
  VoveoWorkspaceDesignScan,
  VoveoWorkspaceFinding,
  VoveoWorkspaceFindingKind
} from './workspace-scan-types'
