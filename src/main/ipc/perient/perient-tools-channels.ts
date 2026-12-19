// Clean-room MIT IPC channel definitions for Ceruden desktop tools.

export const PERIENT_TOOLS_IPC_CHANNELS = [
  'perient:tailscale:getStatus',
  'perient:tailscale:start',
  'perient:tailscale:stop',
  'perient:shoulder:listSessions',
  'perient:shoulder:createSession',
  'perient:shoulder:revokeSession',
  'perient:shoulder:getAuditLog',
  'perient:design:runAudit',
  'perient:runners:listCatalog',
  'perient:runners:probe',
  'perient:runners:generateColabNotebook',
  'perient:runners:renderModelsYaml',
  'perient:hygiene:runAudit',
  'perient:hygiene:exportSarif',
  'perient:studio:applySourcePatch',
  'perient:studio:undoSourcePatch',
  'perient:studio:listSnapshots',
  'perient:studio:saveDesignRules',
  'perient:canvas:promoteToVite',
  'perient:cloud:getStatus',
  'perient:cloud:createSandbox',
  'perient:cloud:stopSandbox'
] as const

export type PerientToolsIpcChannel = (typeof PERIENT_TOOLS_IPC_CHANNELS)[number]
