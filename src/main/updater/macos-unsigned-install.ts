import { existsSync } from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { isExternallyManagedLinuxInstall } from './linux-package/linux-update-package-type'

/** macOS only swaps in an update signed by the same developer, so an unsigned build must be replaced by hand. */
export function isUnsignedMacInstall(): boolean {
  return (
    process.platform === 'darwin' &&
    app.isPackaged &&
    Boolean(process.resourcesPath) &&
    existsSync(path.join(process.resourcesPath, 'unsigned-build'))
  )
}

/** The release is real, but this install can't apply it itself. */
export function needsManualUpdate(): boolean {
  return isExternallyManagedLinuxInstall() || isUnsignedMacInstall()
}
