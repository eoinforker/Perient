// Boat calls with the outcomes Ceruden treats as normal: an already deleted machine, a trial's limit.
import {
  EphemeralVmFailureError,
  ephemeralVmFailure
} from '../../shared/remote-runtime/ephemeral-vm-recipes/ephemeral-vm-failure-copy'
import type { BoatApiClient, BoatSandbox } from './boat-api-client'
import { BoatApiError } from './boat-api-errors'

const TRIAL_TTL_SECONDS = 2 * 60 * 60

export async function getSandbox(
  client: BoatApiClient,
  id: string,
  signal: AbortSignal | undefined
): Promise<BoatSandbox> {
  const sandbox = await client.get(id, signal)
  if (sandbox.dataExpiredAt) {
    throw new EphemeralVmFailureError(ephemeralVmFailure('cloudComputerGone'))
  }
  return sandbox
}

export async function deleteSandbox(
  client: BoatApiClient,
  id: string,
  signal?: AbortSignal
): Promise<void> {
  try {
    await client.delete(id, signal)
  } catch (error) {
    if (!(error instanceof BoatApiError) || error.status !== 404) {
      throw error
    }
  }
}

export function createWithinTrialLimit(
  client: BoatApiClient,
  args: Parameters<BoatApiClient['create']>[0]
): Promise<BoatSandbox> {
  return withinTrialLimit(args.ttlSeconds, (ttlSeconds) =>
    client.create({
      ...args,
      ttlSeconds,
      // Boat refuses a reused key whose request differs.
      idempotencyKey:
        ttlSeconds === args.ttlSeconds ? args.idempotencyKey : `${args.idempotencyKey}-trial`
    })
  )
}

export async function withinTrialLimit<T>(
  ttlSeconds: number | null,
  call: (ttlSeconds: number | null) => Promise<T>
): Promise<T> {
  try {
    return await call(ttlSeconds)
  } catch (error) {
    if (error instanceof BoatApiError && error.code === 'trial_auto_stop_required') {
      return call(TRIAL_TTL_SECONDS)
    }
    throw error
  }
}
