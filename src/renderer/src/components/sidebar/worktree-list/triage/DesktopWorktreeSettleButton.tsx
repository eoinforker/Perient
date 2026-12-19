import { Check } from 'lucide-react'
import React from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { selectWorktreeActivityStatus } from '../../workspace-card/activity/use-worktree-activity-status'

export const DesktopWorktreeSettleButton = React.memo(function DesktopWorktreeSettleButton({
  worktreeId,
  triageId,
  hostId,
  label,
  onSettle
}: {
  worktreeId: string
  triageId: string
  hostId: ExecutionHostId
  label: string
  onSettle: (id: string, label?: string) => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const isWorking = useAppStore((state) => {
    const status = selectWorktreeActivityStatus(state, worktreeId, hostId)
    return status === 'working' || status === 'monitoring'
  })
  if (isWorking) {
    return null
  }
  const settleActionLabel = t('components.sidebar.triage.settleAction', 'Settle')
  const ariaLabel = t('components.sidebar.triage.settleNamed', 'Settle {{label}}', { label })

  return (
    <div
      data-desktop-triage-settle-wrap=""
      className="pointer-events-none absolute right-2 top-1/2 z-10 -translate-y-1/2 opacity-0 transition-opacity duration-150 group-hover/triage-row:pointer-events-auto group-hover/triage-row:opacity-100 group-focus-within/triage-row:pointer-events-auto group-focus-within/triage-row:opacity-100 motion-reduce:transition-none"
    >
      <Button
        type="button"
        variant="secondary"
        size="xs"
        data-desktop-triage-settle={triageId}
        aria-label={ariaLabel}
        title={settleActionLabel}
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          onSettle(triageId, label)
        }}
      >
        <Check className="size-3" />
        <span>{settleActionLabel}</span>
      </Button>
    </div>
  )
})
