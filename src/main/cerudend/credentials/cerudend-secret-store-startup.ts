import { join } from 'node:path'
import { prepareCerudendSecretStore } from '../host-runtime/cerudend-host-adapters'

export async function prepareCerudendSecretStoreAndMigrate(userDataPath: string): Promise<void> {
  const { getSecretStore } = await import('../../../shared/secure-storage/secret-store')
  const { reportSecretProtectionGap } = await import('../../host/secret-protection-report')
  const { migratePlaintextCredentials, cerudendCredentialRoot } =
    await import('./cerudend-plaintext-credential-migration')
  // Keep sealing keys outside disposable CERUDEN_USER_DATA roots.
  if (await prepareCerudendSecretStore(cerudendCredentialRoot(), userDataPath)) {
    await migratePlaintextCredentials(getSecretStore())
  }
  reportSecretProtectionGap({ dataFile: join(userDataPath, 'ceruden-data.json') })
}
