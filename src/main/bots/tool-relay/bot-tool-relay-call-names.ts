// The bot and server names behind a relayed call's ids, read only when the owner is asked about it.
import { readBotToolsSnapshot } from '../bot-tools-file'
import { readHostEntries } from '../../mcp-servers/mcp-host-list'
import type { ToolCallNames } from '../../agent-policy/agent-policy-service'
import type { RelayFolders } from './bot-tool-relay-grants'
import { toolGrantBotName } from './kept-tool-grants'

export async function relayCallNames(
  owner: string,
  scope: keyof RelayFolders,
  folder: string,
  integration: string
): Promise<ToolCallNames> {
  const servers =
    scope === 'host'
      ? (await readHostEntries(folder)).entries
      : (await readBotToolsSnapshot(folder)).servers.map((server) => ({ id: '', server }))
  const found = servers.find(
    ({ id, server }) => id === integration || ('url' in server && server.credential === integration)
  )
  return { agentName: toolGrantBotName(owner), integrationName: found?.server.name ?? null }
}
