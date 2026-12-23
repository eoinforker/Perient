import { ipcRenderer } from 'electron'
import type {
  CloudComputerActionResult,
  CloudComputerKeyResult,
  CloudComputerList,
  CloudComputerPreferences,
  CloudComputerStatus
} from '../../../shared/cloud-computer/cloud-computer'

export type CloudComputerApi = {
  status: () => Promise<CloudComputerStatus>
  /** Checks the key with Boat first; a refused key is never saved. */
  saveKey: (args: { key: string }) => Promise<CloudComputerKeyResult>
  clearKey: () => Promise<CloudComputerStatus>
  setPreferences: (preferences: CloudComputerPreferences) => Promise<CloudComputerStatus>
  /** Asks Boat what is running, joined with this install's records. */
  list: () => Promise<CloudComputerList>
  /** `sleep` and `remove` are for computers no workspace here is using. */
  sleep: (args: { machineId: string }) => Promise<CloudComputerActionResult>
  remove: (args: { machineId: string }) => Promise<CloudComputerActionResult>
  forget: (args: { runtimeId: string }) => Promise<void>
}

export const cloudComputerApi: CloudComputerApi = {
  status: () => ipcRenderer.invoke('cloudComputer:status'),
  saveKey: (args) => ipcRenderer.invoke('cloudComputer:saveKey', args),
  clearKey: () => ipcRenderer.invoke('cloudComputer:clearKey'),
  setPreferences: (preferences) => ipcRenderer.invoke('cloudComputer:setPreferences', preferences),
  list: () => ipcRenderer.invoke('cloudComputer:list'),
  sleep: (args) => ipcRenderer.invoke('cloudComputer:sleep', args),
  remove: (args) => ipcRenderer.invoke('cloudComputer:remove', args),
  forget: (args) => ipcRenderer.invoke('cloudComputer:forget', args)
}
