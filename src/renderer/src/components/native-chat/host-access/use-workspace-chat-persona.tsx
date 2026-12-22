import { BotMascotBitmapTile } from '@/components/bots/BotMascotBitmapTile'
import type { BotChatHome } from '@/components/bots/bot-workspace'
import { useRepoMarkColor } from '@/components/repo/RepoMark'
import { useCrewFace, crewTileColor } from '@/components/sidebar/workspace-card/crew/crew-face'
import { useTranslate } from '@/i18n/use-translate'
import { getRuntimeTargetHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { useRepoById } from '@/store/repos/use-repository-catalog'
import { useWorktreeById } from '@/store/workspaces/selection/use-selected-worktree'
import { formatAgentTypeLabel } from '../../../../../shared/agent-status/presentation/agent-type-label'
import type { AgentType } from '../../../../../shared/agent-status/contracts/agent-status-types'
import { NATIVE_CHAT_EMPTY_STATE_COPY } from '../../../../../shared/native-chat/native-chat-empty-state'
import type { NativeChatPersona } from './NativeChatEmptyState'

/** A new chat in a workspace opens with the face its sidebar card wears. */
export function useWorkspaceChatPersona(
  home: BotChatHome | null,
  agent: AgentType
): NativeChatPersona | null {
  const t = useTranslate()
  const worktree = useWorktreeById(
    home?.worktreeId ?? null,
    home ? getRuntimeTargetHostId(home.target) : undefined
  )
  const color = useRepoMarkColor(useRepoById(worktree?.repoId ?? null))
  const face = useCrewFace(worktree ?? null)
  if (!worktree) {
    return null
  }
  const name = formatAgentTypeLabel(agent)
  return {
    icon: (
      <BotMascotBitmapTile id={face} color={crewTileColor(color)} className="size-16 rounded-2xl" />
    ),
    name,
    title: t('components.native-chat.state.workspace.title', 'What’s first in {{name}}?', {
      name: worktree.displayName
    }),
    subtitle: t(
      'components.native-chat.state.empty.subtitle',
      NATIVE_CHAT_EMPTY_STATE_COPY.empty.subtitle,
      { value0: name }
    )
  }
}
