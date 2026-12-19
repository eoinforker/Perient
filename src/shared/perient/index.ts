export {
  emptyManualEditStyles,
  isManualEditStyleProp,
  MANUAL_EDIT_STYLE_GROUPS,
  MANUAL_EDIT_STYLE_PROPS,
  STUDIO_VIEWPORT_PRESETS,
  type ManualEditHistory,
  type ManualEditKind,
  type ManualEditPatch,
  type ManualEditRect,
  type ManualEditStyleProp,
  type ManualEditStyles,
  type PerientBridgeAnchorCandidatePayload,
  type PerientBridgeMessage,
  type PerientBridgePinPayload,
  type SelectedElementSnapshot,
  type StudioToolMode,
  type StudioViewportDimensions,
  type StudioViewportPreset
} from './edit-mode/types'

export {
  buildBeforeAfterSummary,
  buildResetElementPatch,
  buildRuntimeOverridesCss,
  buildSourcePatchDiff,
  buildStylePatch,
  buildTextPatch,
  camelToKebab,
  clearEditHistory,
  collapsePatchesByTarget,
  countPendingEdits,
  createManualEditHistory,
  createSnapshotStack,
  escapeCssAttrValue,
  formatEditPatchesForAgent,
  mapCssPropToTailwind,
  PERIENT_OVERRIDES_STYLE_ID,
  pushEditPatch,
  pushSnapshot,
  redoEditPatch,
  redoSnapshot,
  sanitizeCssSelector,
  sanitizeCssValue,
  sanitizeStyleMap,
  undoEditPatch,
  undoSnapshot,
  type BeforeAfterSummary,
  type CollapsedTargetEdits,
  type SourcePatchDiffBundle,
  type SourcePatchTargetDiff,
  type StudioSnapshotStack,
  type StudioVisualSnapshot
} from './edit-mode/source-patches'

export {
  buildApplyOverridesScript,
  buildApplyTextScript,
  buildDestroyBridgeScript,
  buildPerientEditBridgeScript,
  buildScanAnchorsScript,
  buildSetBridgeModeScript,
  parseBridgeConsoleMessage,
  PERIENT_BRIDGE_PREFIX
} from './edit-mode/bridge-script'

export {
  addGuide,
  computeRulerTicks,
  formatGuidesForAgent,
  moveGuide,
  removeGuide,
  snapToGuides,
  type AlignmentGuide,
  type GuideOrientation,
  type GuideSnapResult,
  type RulerScaleMetrics,
  type RulerTick
} from './edit-mode/rulers-guides'

export {
  buildLayoutDefectDetectorScript,
  createMultiViewportVerificationPlan,
  createVisualVerificationState,
  detectLayoutDefectsFromBoxes,
  formatLayoutDefectsForAgent,
  markVisualVerificationSeenByModel,
  MULTI_VIEWPORT_TARGETS,
  parseLayoutDefectScriptResult,
  recordViewportCapture,
  type LayoutDefect,
  type LayoutDefectKind,
  type LayoutDefectReport,
  type LayoutDefectSeverity,
  type LayoutScanTelemetry,
  type MultiViewportVerificationPlan,
  type RenderedBoxSample,
  type VerificationViewportKey,
  type ViewportVerificationTarget,
  type VisualVerificationState,
  type VisualVerificationStatus
} from './edit-mode/layout-defects'

export {
  extractKeyframes,
  formatMotionBriefForAgent,
  recordPointerSample,
  recordTranscriptSegment,
  startSession,
  stopSession,
  type MotionCaptureSession,
  type MotionKeyframe,
  type MotionKeyframeReason,
  type PointerEventKind,
  type PointerSample,
  type TranscriptSegment
} from './edit-mode/motion-capture'

export type {
  AnchorResolution,
  AnchorStatus,
  CommentAnchor,
  CommentAnchorCandidate,
  CommentReply,
  CommentThread
} from './comments/types'

export { formatCommentThreadsForAgent, resolveAnchorStatus } from './comments/anchor'

export {
  computeWeightedComposite,
  createInitialCritiqueState,
  CRITIQUE_PANELIST_ROLES,
  CRITIQUE_ROLE_WEIGHTS,
  critiqueReducer,
  getCritiqueScoreHistory,
  type CritiqueAction,
  type CritiqueDegradedReason,
  type CritiqueDimScore,
  type CritiqueFailedCause,
  type CritiquePanelEvent,
  type CritiquePanelistRole,
  type CritiquePanelistView,
  type CritiqueParserWarning,
  type CritiqueParserWarningKind,
  type CritiqueResetAction,
  type CritiqueRound,
  type CritiqueRoundDecision,
  type CritiqueRunConfig,
  type CritiqueScorePoint,
  type CritiqueShipStatus,
  type CritiqueState
} from './critique/reducer'

export {
  createCritiqueStreamParser,
  CRITIQUE_ROLE_ALIASES,
  normalizeCritiquePanelistRole,
  parseCritiqueStreamBlock,
  type CritiqueStreamParser,
  type CritiqueStreamParseResult,
  type ParseCritiqueOptions
} from './critique/critique-stream-parser'

export type {
  CanvasArtboard,
  CanvasBoardState,
  CanvasExportDescriptor,
  CanvasExportFormat,
  CanvasExportScale,
  CanvasSection,
  CanvasSectionTone,
  CanvasViewportPreset,
  ViteProjectFile,
  ViteProjectScaffold
} from './canvas/canvas-types'

export {
  createArtboard,
  createBlankCanvasBoard,
  generateVariationGrid,
  groupArtboardsIntoSection,
  moveArtboard,
  removeArtboard,
  renameArtboard,
  resizeArtboard,
  setCompareArtboards,
  updateArtboardSource
} from './canvas/canvas-store'

export {
  buildAllExportDescriptors,
  buildCanvasExportDescriptor,
  buildStandaloneArtboardHtml,
  promoteCanvasToViteProject
} from './canvas/canvas-export'

export {
  approveDesignMemoryProposal,
  dismissDesignMemoryProposal,
  distillDesignMemoryProposals,
  extractSignalsFromCommentThreads,
  extractSignalsFromCritiqueState,
  extractSignalsFromStudioEdits,
  formatApprovedRulesMarkdown,
  type DesignMemoryCategory,
  type DesignMemoryProposal,
  type DesignMemoryProposalStatus,
  type DesignMemorySignal,
  type DesignMemorySignalKind,
  type DesignMemoryTargetFile
} from './memory/design-memory-distiller'
