import React, { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useWorktreeAgentExpansionState } from '../activity/worktree-card-agents-expansion-state'
import type { WorktreeCardController } from '../controller/use-worktree-card-controller'
import { useWorktreeCardTitleStatus } from '../surface/worktree-card-title-status'
import { crewMood, crewVoice } from './crew-voice'

/** What this card's agent last said, beside its marks. An open agent list already says it, line by line. */
export function WorktreeCardCrewVoice({
  card
}: {
  card: WorktreeCardController
}): React.JSX.Element | null {
  const t = useTranslate()
  const mood = crewMood(useWorktreeCardTitleStatus())
  const { compactRootListExpanded } = useWorktreeAgentExpansionState(
    card.worktree.id,
    card.worktree.hostId
  )
  const rows = card.inlineAgentRows
  const said = useMemo(
    () => (compactRootListExpanded ? '' : crewVoice(rows, mood)),
    [compactRootListExpanded, mood, rows]
  )
  const voice =
    said ||
    (mood === 'needs'
      ? t('sidebar.crew.waiting', 'Waiting for you')
      : mood === 'idle' && rows.length > 0
        ? t('sidebar.crew.quiet', 'No messages yet')
        : '')
  if (compactRootListExpanded || !voice) {
    return null
  }
  return (
    <span
      className={cn(
        'min-w-0 flex-1 truncate text-xs leading-4',
        mood === 'needs' ? 'text-agent-question-text' : 'text-muted-foreground'
      )}
    >
      {voice}
    </span>
  )
}
