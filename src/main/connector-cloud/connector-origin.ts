import { cleanCloudServiceOrigin } from '../../shared/network/cloud-service-url'

// Perient does not default to an upstream connector host; set PERIENT_CONNECTOR_URL (or CERUDEN_CONNECTOR_URL) to self-host.
export const DEFAULT_CONNECTOR_ORIGIN = ''

export function resolveConnectorOrigin(env: NodeJS.ProcessEnv, packaged: boolean): string {
  const configured = env.PERIENT_CONNECTOR_URL?.trim() || env.CERUDEN_CONNECTOR_URL?.trim()
  return cleanCloudServiceOrigin(configured, !packaged) ?? DEFAULT_CONNECTOR_ORIGIN
}
