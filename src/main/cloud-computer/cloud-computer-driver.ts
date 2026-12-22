import type { EnvironmentRecipeDriver } from '../environment-providers/environment-recipe-driver'
import { trustHostKey } from '../ssh/host-keys/ssh-host-key-store'
import { BoatApiClient } from './boat-api-client'
import { readBoatKey } from './boat-key-store'
import { BoatRecipeDriver } from './boat-recipe-driver'
import { readGitHubToken } from './cloud-computer-github-sign-in'
import { ensureCloudComputerSshKey, readCloudComputerPreferences } from './cloud-computer-files'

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
    trustHostKey: (query) => trustHostKey(query)
  })
}

/** CERUDEN_BOAT_API_URL points development builds at a stand-in server. */
export function boatClient(key: string): BoatApiClient {
  const base = process.env.CERUDEN_BOAT_API_URL
  return new BoatApiClient(key, base ? { base } : {})
}
