import { app } from 'electron'
import type { Store } from '../../persistence/loading-store/store'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import {
  isCloudComputerRecipe,
  parseCloudComputerPreferences,
  type CloudComputerActionResult,
  type CloudComputerKeyResult,
  type CloudComputerList,
  type CloudComputerStatus
} from '../../../shared/cloud-computer/cloud-computer'
import {
  ephemeralVmFailure,
  type EphemeralVmFailure
} from '../../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-failure-copy'
import {
  listEphemeralVmRuntimes,
  updateEphemeralVmRuntimeStatus
} from '../../../shared/remote-runtime/ephemeral-vm-store/ephemeral-vm-runtime-store'
import { boatAccount } from '../../cloud-computer/boat-account'
import { toFailure } from '../../cloud-computer/boat-recipe-values'
import type {
  CloudComputerAccount,
  ProviderComputer
} from '../../cloud-computer/cloud-computer-account'
import { joinCloudComputers } from '../../cloud-computer/cloud-computer-inventory'
import { cleanupOwnedEphemeralVmRuntime } from '../../ephemeral-vm/owned-runtime-cleanup'
import { BoatApiError } from '../../cloud-computer/boat-api-errors'
import {
  boatKeyProtection,
  clearBoatKey,
  readBoatKey,
  saveBoatKey
} from '../../cloud-computer/boat-key-store'
import { boatClient } from '../../cloud-computer/cloud-computer-driver'
import {
  ensureCloudComputerSshKey,
  installIdOf,
  readCloudComputerPreferences,
  writeCloudComputerPreferences
} from '../../cloud-computer/cloud-computer-files'

async function readStatus(): Promise<CloudComputerStatus> {
  const preferences = await readCloudComputerPreferences(app.getPath('userData'))
  const keyProtection = await boatKeyProtection()
  try {
    const key = await readBoatKey()
    return {
      ...preferences,
      key: key ? 'saved' : 'none',
      keyHint: key?.slice(-4) ?? null,
      keyProtection
    }
  } catch {
    return { ...preferences, key: 'unreadable', keyHint: null, keyProtection }
  }
}

async function checkAndSaveKey(key: string): Promise<CloudComputerKeyResult> {
  try {
    await boatClient(key).accountId()
  } catch (error) {
    if (error instanceof BoatApiError && error.status === null) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerOffline') }
    }
    if (error instanceof BoatApiError && error.status === 401) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerKeyRefused') }
    }
    return { ok: false, ...toFailure(error) }
  }
  await saveBoatKey(key)
  return { ok: true }
}

async function listComputers(): Promise<CloudComputerList> {
  const userDataPath = app.getPath('userData')
  let found: ProviderComputer[] | null = null
  let failure: EphemeralVmFailure | null = null
  try {
    const key = await readBoatKey()
    found = key ? await boatAccount(boatClient(key)).list() : null
  } catch (error) {
    failure = toFailure(error)
  }
  const installId = found?.length
    ? installIdOf(await ensureCloudComputerSshKey(userDataPath))
    : null
  // Read after the answer, so a create that finished meanwhile is matched.
  const runtimes = listEphemeralVmRuntimes(userDataPath)
  return { computers: joinCloudComputers(found, runtimes, installId), failure }
}

/** For computers no record here covers; the others go through their record's own steps. */
async function actOnUnlinked(
  machineId: unknown,
  act: (account: CloudComputerAccount, id: string) => Promise<void>
): Promise<CloudComputerActionResult> {
  try {
    const key = await readBoatKey()
    if (!key) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerKeyMissing') }
    }
    const account = boatAccount(boatClient(key))
    const runtimes = listEphemeralVmRuntimes(app.getPath('userData'))
    const target = joinCloudComputers(await account.list(), runtimes, null).find(
      (computer) => computer.machineId === machineId && computer.runtimeId === null
    )
    if (!target?.machineId) {
      return { ok: false, ...ephemeralVmFailure('cloudComputerGone') }
    }
    await act(account, target.machineId)
    return { ok: true }
  } catch (error) {
    return { ok: false, ...toFailure(error) }
  }
}

/** Drops a record whose computer is on an account this install can no longer reach. */
async function forgetComputer(store: Store, runtimeId: unknown): Promise<void> {
  const userDataPath = app.getPath('userData')
  const record = listEphemeralVmRuntimes(userDataPath).find(({ id }) => id === runtimeId)
  if (
    !record ||
    !isCloudComputerRecipe({ id: record.recipeId }) ||
    record.cleanupLastErrorCode !== 'cloudComputerOtherAccount'
  ) {
    throw new Error('Only a computer on another account can be removed from the list.')
  }
  updateEphemeralVmRuntimeStatus(userDataPath, record.id, {
    status: 'cleaned',
    cleanupStatus: 'succeeded',
    cleanupLastError: null
  })
  await cleanupOwnedEphemeralVmRuntime(store, userDataPath, record.id)
}

export function registerCloudComputerHandlers(store: Store, ipc: IpcHandleRegistrar): void {
  ipc.handle('cloudComputer:list', () => listComputers())
  ipc.handle('cloudComputer:sleep', (_event, args: { machineId?: unknown }) =>
    actOnUnlinked(args?.machineId, (account, id) => account.sleep(id))
  )
  ipc.handle('cloudComputer:remove', (_event, args: { machineId?: unknown }) =>
    actOnUnlinked(args?.machineId, (account, id) => account.remove(id))
  )
  ipc.handle('cloudComputer:forget', (_event, args: { runtimeId?: unknown }) =>
    forgetComputer(store, args?.runtimeId)
  )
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
