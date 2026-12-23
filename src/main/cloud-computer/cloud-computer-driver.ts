import { app } from 'electron'
import type { EnvironmentRecipeDriver } from '../environment-providers/environment-recipe-driver'
import { trustHostKey } from '../ssh/host-keys/ssh-host-key-store'
import { BoatApiClient } from './boat-api-client'
import { readBoatKey } from './boat-key-store'
import { BoatRecipeDriver } from './boat-recipe-driver'
import { readGitHubToken } from './cloud-computer-github-sign-in'
import {
  createAccountLedger,
  ensureCloudComputerSshKey,
  readCloudComputerPreferences
} from './cloud-computer-files'

export function createCloudComputerDriver(
  repoPath: string,
  userDataPath: string
): EnvironmentRecipeDriver {
  return new BoatRecipeDriver(repoPath, {
    client: async () => {
      const key = await readBoatKey()
      return key ? boatClient(key) : null
    },
    preferences: () => readCloudComputerPreferences(userDataPath),
    sshKey: () => ensureCloudComputerSshKey(userDataPath),
    gitHubToken: readGitHubToken,
    accounts: createAccountLedger(userDataPath),
    trustHostKey: (query) => trustHostKey(query)
  })
}

/** CERUDEN_BOAT_API_URL points development builds at a stand-in server; an installed app would leak the key. */
export function boatClient(key: string): BoatApiClient {
  const base = app.isPackaged ? undefined : process.env.CERUDEN_BOAT_API_URL
  return new BoatApiClient(key, base ? { base } : {})
}
