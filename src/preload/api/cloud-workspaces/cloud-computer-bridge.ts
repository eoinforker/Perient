import { ipcRenderer } from 'electron'
import type {
  CerudenCloudBillingPack,
  CloudComputerActionResult,
  CloudComputerKeyResult,
  CloudComputerList,
  CloudComputerPreferences,
  CloudComputerProvider,
  CloudComputerStatus,
  CloudComputerUrlResult
} from '../../../shared/cloud-computer/cloud-computer'

export type CloudComputerApi = {
  status: () => Promise<CloudComputerStatus>
  /** Starts 1-click browser GitHub sign-in to Ceruden Cloud and returns the URL to open. */
  startSignIn: () => Promise<CloudComputerUrlResult>
  /** Creates a Stripe Checkout session URL for prepaid credits or Pro/Team plans. */
  createCheckout: (args: { pack: CerudenCloudBillingPack }) => Promise<CloudComputerUrlResult>
  /** Creates a Stripe Customer Portal URL to manage cards, invoices, and subscriptions. */
  createBillingPortal: () => Promise<CloudComputerUrlResult>
  /** Subscribes to deep-link auth completion events from main process. */
  onStatusChanged: (
    listener: (result: { ok: true; handle: string } | { ok: false; error: string }) => void
  ) => () => void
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
  startSignIn: () => ipcRenderer.invoke('cloudComputer:startSignIn'),
  createCheckout: (args) => ipcRenderer.invoke('cloudComputer:createCheckout', args),
  createBillingPortal: () => ipcRenderer.invoke('cloudComputer:createBillingPortal'),
  onStatusChanged: (listener) => {
    const wrapped = (
      _event: Electron.IpcRendererEvent,
      result: { ok: true; handle: string } | { ok: false; error: string }
    ): void => listener(result)
    ipcRenderer.on('cloudComputer:statusChanged', wrapped)
    return () => {
      ipcRenderer.removeListener('cloudComputer:statusChanged', wrapped)
    }
  },
  saveKey: (args) => ipcRenderer.invoke('cloudComputer:saveKey', args),
  clearKey: (args) => ipcRenderer.invoke('cloudComputer:clearKey', args),
  setPreferences: (preferences) => ipcRenderer.invoke('cloudComputer:setPreferences', preferences),
  list: () => ipcRenderer.invoke('cloudComputer:list'),
  sleep: (args) => ipcRenderer.invoke('cloudComputer:sleep', args),
  remove: (args) => ipcRenderer.invoke('cloudComputer:remove', args),
  forget: (args) => ipcRenderer.invoke('cloudComputer:forget', args)
}
