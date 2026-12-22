import React from 'react'
import { BotMascotBitmapTile } from '@/components/bots/BotMascotBitmapTile'
import { useRepoMarkColor, type RepoMarkRepo } from '@/components/repo/RepoMark'
import { cn } from '@/lib/class-names'
import { crewFaceFor, crewTileColor } from './crew-face'
import type { CrewMood } from './crew-voice'

const MOOD_DOT_CLASS: Record<Exclude<CrewMood, 'idle'>, string> = {
  needs: 'bg-agent-question',
  failed: 'bg-destructive',
  working: 'bg-agent-working'
}

/** One piece of work's face on its project's color, wearing its state. */
export function CrewFace({
  identity,
  project,
  mood,
  picture,
  className
}: {
  identity: string
  project: RepoMarkRepo | null | undefined
  mood: CrewMood
  /** A bot's own picture, in place of the workspace's animal. */
  picture?: React.ReactNode
  className?: string
}): React.JSX.Element {
  const color = useRepoMarkColor(project)
  return (
    <span className={cn('relative shrink-0', className)} aria-hidden="true">
      {picture ?? (
        <BotMascotBitmapTile
          id={crewFaceFor(identity)}
          color={crewTileColor(color)}
          className="size-8 rounded-lg"
        />
      )}
      {mood === 'idle' ? null : (
        <span
          className={cn(
            'absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-worktree-sidebar',
            MOOD_DOT_CLASS[mood]
          )}
        />
      )}
    </span>
  )
}
