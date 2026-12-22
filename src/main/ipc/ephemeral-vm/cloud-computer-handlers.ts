import { app } from 'electron'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import {
  parseCloudComputerPreferences,
  type CloudComputerKeyResult,
  type CloudComputerStatus
} from '../../../shared/cloud-computer/cloud-computer'
import { ephemeralVmFailure } from '../../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-failure-copy'
import { BoatApiError } from '../../cloud-computer/boat-api-errors'
import { clearBoatKey, readBoatKey, saveBoatKey } from '../../cloud-computer/boat-key-store'
import { boatClient } from '../../cloud-computer/cloud-computer-driver'
import {
  readCloudComputerPreferences,
  writeCloudComputerPreferences
} from '../../cloud-computer/cloud-computer-files'

async function readStatus(): Promise<CloudComputerStatus> {
  const preferences = await readCloudComputerPreferences(app.getPath('userData'))
  try {
    const key = await readBoatKey()
    return { ...preferences, key: key ? 'saved' : 'none', keyHint: key?.slice(-4) ?? null }
  } catch {
    return { ...preferences, key: 'unreadable', keyHint: null }
  }
}

async function checkAndSaveKey(key: string): Promise<CloudComputerKeyResult> {
  try {
    await boatClient(key).checkKey()
  } catch (error) {
    if (error instanceof BoatApiError && error.status === null) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerOffline') }
    }
    if (error instanceof BoatApiError && error.status === 401) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerKeyRefused') }
    }
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
  await saveBoatKey(key)
  return { ok: true }
}

export function registerCloudComputerHandlers(ipc: IpcHandleRegistrar): void {
  ipc.handle('cloudComputer:status', () => readStatus())
  ipc.handle('cloudComputer:saveKey', (_event, args: { key?: unknown }) => {
    const key = typeof args?.key === 'string' ? args.key.trim() : ''
    // Also keeps line breaks out of the request header.
    return /^[\x21-\x7e]{8,512}$/.test(key)
      ? checkAndSaveKey(key)
      : { ok: false, ...ephemeralVmFailure('cloudComputerKeyRefused') }
  })
  ipc.handle('cloudComputer:clearKey', async () => {
    await clearBoatKey()
    return readStatus()
  })
  ipc.handle('cloudComputer:setPreferences', async (_event, value: unknown) => {
    await writeCloudComputerPreferences(
      app.getPath('userData'),
      parseCloudComputerPreferences(value)
    )
    return readStatus()
  })
}
