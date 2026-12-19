import { ipcRenderer } from 'electron'
import type { PreloadApi } from '../../api-types'
import type {
  CerudenCloudProvider,
  PerientDesignAuditArgs,
  PerientShoulderCreateArgs,
  PerientTailscaleStartArgs
} from './perient-tools-api'

export const perientToolsApi = {
  tailscale: {
    getStatus: () => ipcRenderer.invoke('perient:tailscale:getStatus'),
    start: (args?: PerientTailscaleStartArgs) =>
      ipcRenderer.invoke('perient:tailscale:start', args),
    stop: () => ipcRenderer.invoke('perient:tailscale:stop')
  },
  shoulder: {
    listSessions: () => ipcRenderer.invoke('perient:shoulder:listSessions'),
    createSession: (args: PerientShoulderCreateArgs) =>
      ipcRenderer.invoke('perient:shoulder:createSession', args),
    revokeSession: (id: string) => ipcRenderer.invoke('perient:shoulder:revokeSession', id),
    getAuditLog: () => ipcRenderer.invoke('perient:shoulder:getAuditLog')
  },
  runDesignAudit: (args: PerientDesignAuditArgs) =>
    ipcRenderer.invoke('perient:design:runAudit', args),
  runners: {
    listCatalog: () => ipcRenderer.invoke('perient:runners:listCatalog'),
    probe: (args: { id: string; baseUrl?: string }) =>
      ipcRenderer.invoke('perient:runners:probe', args),
    generateColabNotebook: (args: { modelId: string; quantization?: string }) =>
      ipcRenderer.invoke('perient:runners:generateColabNotebook', args),
    renderModelsYaml: (args: { runnerId: string; baseUrl: string; modelIds: readonly string[] }) =>
      ipcRenderer.invoke('perient:runners:renderModelsYaml', args)
  },
  hygiene: {
    runAudit: (args: { workspacePath: string }) =>
      ipcRenderer.invoke('perient:hygiene:runAudit', args),
    exportSarif: (args: { workspacePath: string }) =>
      ipcRenderer.invoke('perient:hygiene:exportSarif', args)
  },
  studio: {
    applySourcePatch: (args: {
      workspacePath: string
      filePath: string
      line?: number
      search: string
      replace: string
      snapshotId?: string
    }) => ipcRenderer.invoke('perient:studio:applySourcePatch', args),
    undoSourcePatch: (args: { workspacePath: string; snapshotId: string }) =>
      ipcRenderer.invoke('perient:studio:undoSourcePatch', args),
    listSnapshots: (args: { workspacePath: string }) =>
      ipcRenderer.invoke('perient:studio:listSnapshots', args),
    saveDesignRules: (args: { workspacePath: string; rulesMarkdown: string }) =>
      ipcRenderer.invoke('perient:studio:saveDesignRules', args)
  },
  canvas: {
    promoteToVite: (args: { targetDir: string; projectName: string; html: string; css?: string }) =>
      ipcRenderer.invoke('perient:canvas:promoteToVite', args)
  },
  cloud: {
    getStatus: () => ipcRenderer.invoke('perient:cloud:getStatus'),
    createSandbox: (args: {
      name: string
      repoUrl?: string
      region?: string
      provider?: CerudenCloudProvider
    }) => ipcRenderer.invoke('perient:cloud:createSandbox', args),
    stopSandbox: (id: string) => ipcRenderer.invoke('perient:cloud:stopSandbox', id)
  }
} satisfies NonNullable<PreloadApi['perient']>
