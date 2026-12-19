import type React from 'react'
import { lazy, Suspense, type RefObject } from 'react'
import type { BrowserViewportPresetId } from '../../../../shared/browser/workspaces/browser-workspace-types'
import type { StudioAnnotationSender } from './studio-agent-delivery'
import type { BrowserPaneStudioController } from './useBrowserPaneStudio'

const PerientStudioHost = lazy(() => import('./PerientStudioHost'))

export { useBrowserPaneStudio } from './useBrowserPaneStudio'

export function PerientStudioPortal({
  studio,
  browserTab,
  workspaceId,
  worktreeId,
  isActive,
  pageUrl,
  documentGeneration,
  webviewRef,
  chromeHeaderRef,
  drawerContainer,
  annotationSend
}: {
  studio: BrowserPaneStudioController
  browserTab: { id: string; viewportPresetId?: BrowserViewportPresetId | null }
  workspaceId: string
  worktreeId: string
  isActive: boolean
  pageUrl: string
  documentGeneration: number
  webviewRef: RefObject<Electron.WebviewTag | null>
  chromeHeaderRef: RefObject<HTMLDivElement | null>
  drawerContainer: HTMLDivElement | null
  annotationSend: StudioAnnotationSender
}): React.JSX.Element | null {
  if (!studio.open) {
    return null
  }
  return (
    <Suspense fallback={null}>
      <PerientStudioHost
        browserPageId={browserTab.id}
        workspaceId={workspaceId}
        worktreeId={worktreeId}
        isActive={isActive}
        pageUrl={pageUrl}
        documentGeneration={documentGeneration}
        viewportPresetId={browserTab.viewportPresetId ?? null}
        webviewRef={webviewRef}
        chromeHeaderRef={chromeHeaderRef}
        drawerContainer={drawerContainer}
        annotationSend={annotationSend}
        requestCloseRef={studio.requestCloseRef}
        onClose={studio.closeImmediate}
      />
    </Suspense>
  )
}
