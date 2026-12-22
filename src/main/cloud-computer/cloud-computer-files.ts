// What Ceruden keeps beside its other settings for cloud computers: the choices and the SSH key.
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { loadSsh2 } from '../ssh/authentication/ssh2-module-load'
import { stageCredentialFile } from '../credentials/credential-file-io'
import {
  parseCloudComputerPreferences,
  type CloudComputerPreferences
} from '../../shared/cloud-computer/cloud-computer'

const DIRECTORY = 'cloud-computer'

export async function readCloudComputerPreferences(
  userDataPath: string
): Promise<CloudComputerPreferences> {
  const text = await readTextIfPresent(join(userDataPath, DIRECTORY, 'preferences.json'))
  try {
    return parseCloudComputerPreferences(text === null ? null : JSON.parse(text))
  } catch {
    return parseCloudComputerPreferences(null)
  }
}

export async function writeCloudComputerPreferences(
  userDataPath: string,
  preferences: CloudComputerPreferences
): Promise<void> {
  await stageCredentialFile(
    join(userDataPath, DIRECTORY, 'preferences.json'),
    JSON.stringify(preferences),
    { durable: true, createDirectory: true }
  )
}

export type CloudComputerSshKey = { privateKeyPath: string; publicKey: string }

let pending: Promise<CloudComputerSshKey> | null = null

/** One key per install, made on first use; Boat gets only its public half. */
export function ensureCloudComputerSshKey(userDataPath: string): Promise<CloudComputerSshKey> {
  pending ??= readOrCreateSshKey(userDataPath).finally(() => {
    pending = null
  })
  return pending
}

async function readOrCreateSshKey(userDataPath: string): Promise<CloudComputerSshKey> {
  const { utils: sshUtils } = loadSsh2()
  const directory = join(userDataPath, DIRECTORY)
  const privateKeyPath = join(directory, 'id_ed25519')
  const saved = await readTextIfPresent(privateKeyPath)
  const parsed = saved === null ? null : sshUtils.parseKey(saved)
  if (parsed && !(parsed instanceof Error)) {
    const [key] = [parsed].flat()
    return {
      privateKeyPath,
      publicKey: `${key.type} ${key.getPublicSSH().toString('base64')} ceruden`
    }
  }
  const pair = sshUtils.generateKeyPairSync('ed25519', { comment: 'ceruden' })
  await mkdir(directory, { recursive: true })
  await stageCredentialFile(privateKeyPath, pair.private, { durable: true, createDirectory: true })
  return { privateKeyPath, publicKey: pair.public }
}

async function readTextIfPresent(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return null
    }
    throw error
  }
}
