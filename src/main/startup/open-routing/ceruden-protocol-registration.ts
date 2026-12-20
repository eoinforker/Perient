import type { App } from 'electron'

const REGISTERED_PROTOCOL_SCHEMES = ['ceruden', 'cerufox', 'perient', 'ceruden'] as const

/**
 * Registers `ceruden://`, `cerufox://`, `perient://`, and `ceruden://` with Windows, which NSIS
 * installs leave unregistered; macOS reads them from Info.plist and Linux packages from the desktop
 * entry. Only packaged desktop launches register, so dev, test and serve runs never take over the
 * machine's handler.
 */
export function registerCerudenProtocolClient(
  app: Pick<App, 'isPackaged' | 'isDefaultProtocolClient' | 'setAsDefaultProtocolClient'>,
  options: { platform: NodeJS.Platform; desktopLaunch: boolean }
): boolean {
  if (options.platform !== 'win32' || !app.isPackaged || !options.desktopLaunch) {
    return false
  }
  let registeredAny = false
  for (const scheme of REGISTERED_PROTOCOL_SCHEMES) {
    if (app.isDefaultProtocolClient(scheme)) {
      continue
    }
    try {
      if (app.setAsDefaultProtocolClient(scheme)) {
        registeredAny = true
      }
    } catch (error) {
      console.warn(`[protocol] Failed to register ${scheme}:// links:`, error)
    }
  }
  return registeredAny
}
