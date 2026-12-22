import { ipcRenderer } from 'electron'
import type {
  CloudComputerKeyResult,
  CloudComputerPreferences,
  CloudComputerStatus
} from '../../../shared/cloud-computer/cloud-computer'

export type CloudComputerApi = {
  status: () => Promise<CloudComputerStatus>
  /** Checks the key with Boat first; a refused key is never saved. */
  saveKey: (args: { key: string }) => Promise<CloudComputerKeyResult>
  clearKey: () => Promise<CloudComputerStatus>
  setPreferences: (preferences: CloudComputerPreferences) => Promise<CloudComputerStatus>
}

export const cloudComputerApi: CloudComputerApi = {
  status: () => ipcRenderer.invoke('cloudComputer:status'),
  saveKey: (args) => ipcRenderer.invoke('cloudComputer:saveKey', args),
  clearKey: () => ipcRenderer.invoke('cloudComputer:clearKey'),
  setPreferences: (preferences) => ipcRenderer.invoke('cloudComputer:setPreferences', preferences)
}
