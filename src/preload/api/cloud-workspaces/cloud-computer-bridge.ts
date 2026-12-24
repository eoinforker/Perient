import { ipcRenderer } from 'electron'
import type {
  CloudComputerActionResult,
  CloudComputerKeyResult,
  CloudComputerList,
  CloudComputerPreferences,
  CloudComputerProvider,
  CloudComputerStatus
} from '../../../shared/cloud-computer/cloud-computer'

export type CloudComputerApi = {
  status: () => Promise<CloudComputerStatus>
  /** Checks the key with the selected provider first; a refused key is never saved. */
  saveKey: (args: {
    key: string
    provider?: CloudComputerProvider
  }) => Promise<CloudComputerKeyResult>
  clearKey: (args?: { provider?: CloudComputerProvider }) => Promise<CloudComputerStatus>
  setPreferences: (preferences: CloudComputerPreferences) => Promise<CloudComputerStatus>
  /** Asks configured providers what is running, joined with this install's records. */
  list: () => Promise<CloudComputerList>
  /** `sleep` and `remove` are for computers no workspace here is using. */
  sleep: (args: {
    machineId: string
    provider?: CloudComputerProvider
  }) => Promise<CloudComputerActionResult>
  remove: (args: {
    machineId: string
    provider?: CloudComputerProvider
  }) => Promise<CloudComputerActionResult>
  forget: (args: { runtimeId: string }) => Promise<void>
}

export const cloudComputerApi: CloudComputerApi = {
  status: () => ipcRenderer.invoke('cloudComputer:status'),
  saveKey: (args) => ipcRenderer.invoke('cloudComputer:saveKey', args),
  clearKey: (args) => ipcRenderer.invoke('cloudComputer:clearKey', args),
  setPreferences: (preferences) => ipcRenderer.invoke('cloudComputer:setPreferences', preferences),
  list: () => ipcRenderer.invoke('cloudComputer:list'),
  sleep: (args) => ipcRenderer.invoke('cloudComputer:sleep', args),
  remove: (args) => ipcRenderer.invoke('cloudComputer:remove', args),
  forget: (args) => ipcRenderer.invoke('cloudComputer:forget', args)
}
