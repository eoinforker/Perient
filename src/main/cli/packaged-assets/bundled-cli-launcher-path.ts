import { join } from 'node:path'

// Why `ceruden-ide` on Linux: GNOME Ceruden ships /usr/bin/ceruden, so the CLI never claims that name.
export const LINUX_CLI_COMMAND_NAME = 'ceruden-ide'

// Keep path-only callers independent of cli-installer's Electron dependency.
export function getBundledLauncherPath(
  platform: NodeJS.Platform,
  resourcesPath: string
): string | null {
  if (platform === 'darwin') {
    return join(resourcesPath, 'bin', 'ceruden')
  }
  if (platform === 'linux') {
    return join(resourcesPath, 'bin', LINUX_CLI_COMMAND_NAME)
  }
  if (platform === 'win32') {
    return join(resourcesPath, 'bin', 'ceruden.exe')
  }
  return null
}
