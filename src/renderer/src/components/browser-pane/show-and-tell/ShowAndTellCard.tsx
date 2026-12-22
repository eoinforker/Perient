import { lazy, Suspense } from 'react'
import { ShowAndTellCardView } from './ShowAndTellCardView'
import { usePageRecording } from './use-page-recording'
import { usePageRecordingSend } from './use-page-recording-send'

const ReviewNotesSendMenuContent = lazy(async () => {
  const module = await import('@/components/editor/review-note-delivery/ReviewNotesSendMenuContent')
  return { default: module.ReviewNotesSendMenuContent }
})

/** Mounting starts recording the page; closing drops what wasn't sent. */
export default function ShowAndTellCard({
  browserPageId,
  worktreeId,
  isActive,
  onClose
}: {
  browserPageId: string
  worktreeId: string
  isActive: boolean
  onClose: () => void
}): React.JSX.Element {
  const recording = usePageRecording(browserPageId, isActive)
  const send = usePageRecordingSend({
    worktreeId,
    entries: recording.entries,
    note: recording.note,
    endFrame: recording.endFrame,
    onSent: onClose
  })
  return (
    <ShowAndTellCardView
      recording={recording}
      onClose={onClose}
      send={{
        ...send,
        menu: (
          <Suspense fallback={null}>
            <ReviewNotesSendMenuContent
              worktreeId={worktreeId}
              groupId={send.groupId}
              prompt={send.prompt}
              promptDelivery="submit-after-ready"
              launchSource="notes_send"
              onPromptDelivered={onClose}
            />
          </Suspense>
        )
      }}
    />
  )
}
