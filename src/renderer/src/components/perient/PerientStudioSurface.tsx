import type React from 'react'
import type { RefObject } from 'react'
import type {
  AnchorStatus,
  CommentAnchor,
  SelectedElementSnapshot,
  StudioToolMode,
  StudioViewportPreset
} from '../../../../shared/perient'
import { CerudenBlankCanvas } from './CerudenBlankCanvas'
import type { usePerientComments } from './comments-store'
import { PerientStudioDrawer } from './PerientStudioDrawer'
import { copyStudioText } from './studio-screenshot'
import { StudioRulersOverlay } from './StudioRulersOverlay'
import type { useStudioDispatchActions } from './useStudioDispatchActions'
import type { useStudioEditHistory } from './useStudioEditHistory'
import type { useStudioWorkbenchState } from './useStudioWorkbenchState'

export type PerientStudioSurfaceProps = {
  browserPageId: string
  isWebClient: boolean
  mode: StudioToolMode
  viewport: StudioViewportPreset
  pageUrl: string
  webviewRef: RefObject<Electron.WebviewTag | null>
  selected: SelectedElementSnapshot | null
  anchorStatuses: Record<string, AnchorStatus>
  draftAnchor: CommentAnchor | null
  canSendDirect: boolean
  edits: ReturnType<typeof useStudioEditHistory>
  workbench: ReturnType<typeof useStudioWorkbenchState>
  dispatch: ReturnType<typeof useStudioDispatchActions>
  comments: ReturnType<typeof usePerientComments>
  onSelectViewport: (preset: StudioViewportPreset) => void
  onRequestNewPin: () => void
  onCancelDraft: () => void
  onCreateThread: (anchor: CommentAnchor, body: string, author: string) => void
}

/** Renders Ceruden Studio rulers overlay, Blank Canvas board, and inspector drawer inside the viewport container. */
export function PerientStudioSurface({
  browserPageId,
  isWebClient,
  mode,
  viewport,
  pageUrl,
  webviewRef,
  selected,
  anchorStatuses,
  draftAnchor,
  canSendDirect,
  edits,
  workbench,
  dispatch,
  comments,
  onSelectViewport,
  onRequestNewPin,
  onCancelDraft,
  onCreateThread
}: PerientStudioSurfaceProps): React.JSX.Element {
  return (
    <>
      {!isWebClient ? (
        <StudioRulersOverlay
          visible={workbench.rulersVisible && !workbench.canvasOpen}
          guides={workbench.guides}
          onGuidesChange={workbench.setGuides}
        />
      ) : null}
      {!isWebClient && workbench.canvasOpen ? (
        <CerudenBlankCanvas onClose={workbench.closeCanvas} />
      ) : null}
      <PerientStudioDrawer
        browserPageId={browserPageId}
        isWebClient={isWebClient}
        mode={mode}
        editTab={workbench.editTab}
        viewport={viewport}
        pageUrl={pageUrl}
        webviewRef={webviewRef}
        selected={selected}
        presentPatches={edits.history.present}
        effectiveStyles={edits.effectiveStyles}
        effectiveText={edits.effectiveText}
        hasElementEdits={Boolean(edits.selectedCollapsed)}
        pendingEditCount={edits.pendingEditCount}
        snapshotStack={workbench.snapshotStack}
        verificationState={workbench.verificationState}
        threads={comments.threads}
        activeThreadId={comments.activeThreadId}
        anchorStatuses={anchorStatuses}
        draftAnchor={draftAnchor}
        canSendDirect={canSendDirect}
        critiqueState={dispatch.critiqueState}
        critiqueNotice={dispatch.critiqueNotice}
        isStartingCritique={dispatch.isStartingCritique}
        onEditTabChange={workbench.setEditTab}
        onSelectViewport={onSelectViewport}
        onVerificationChange={workbench.setVerificationState}
        onCaptureSnapshot={workbench.captureSnapshot}
        onUndoSnapshot={workbench.undoVisualSnapshot}
        onRedoSnapshot={workbench.redoVisualSnapshot}
        onSendCustomPrompt={dispatch.sendCustomPrompt}
        onRequestNewPin={onRequestNewPin}
        onCancelDraft={onCancelDraft}
        onCreateThread={onCreateThread}
        onSelectThread={comments.selectThread}
        onAddReply={comments.addReply}
        onToggleResolved={comments.toggleResolved}
        onDeleteThread={comments.deleteThread}
        onCopyOpenNotes={dispatch.copyOpenNotes}
        onInterruptCritique={dispatch.interruptCritique}
        onStartCritique={() => void dispatch.startCritique()}
        onApplyCritiqueReply={dispatch.applyCritiqueReply}
        onResetCritique={dispatch.resetCritique}
        onCopyCritiqueBrief={dispatch.copyCritiqueBrief}
        onChangeStyles={edits.handleChangeStyles}
        onChangeText={edits.handleChangeText}
        onResetElement={edits.handleResetElement}
        onResetAll={edits.handleResetAll}
        onCopyCss={() => copyStudioText(edits.overridesCss)}
        onCopyForAgent={dispatch.sendOrCopyForAgent}
      />
    </>
  )
}
