import { getAppEnvironment, hasAppEnvironment } from '../app-lifecycle/app-environment'

export function getCerudenCliCommandNameForPlatform(platform: NodeJS.Platform): string {
  if (platform === 'linux') {
    return 'ceruden-ide'
  }
  if (platform === 'win32') {
    return 'ceruden.cmd'
  }
  return 'ceruden'
}

/** The GNOME-conflict `ceruden-ide` rename is desktop-only: SSH relays and headless Ceruden servers put plain `ceruden` on PATH. */
export function skipsLinuxCerudenCliRename(isRemote: boolean | undefined): boolean {
  if (isRemote) {
    return true
  }
  // Only a headless server publishes its own launcher; Windows ones (WSL launches) keep the rename.
  const launcher = hasAppEnvironment() ? getAppEnvironment().getCliLauncherPath?.() : null
  return launcher?.endsWith('/ceruden') ?? false
}
