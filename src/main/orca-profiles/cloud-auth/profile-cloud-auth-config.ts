import {
  cleanCloudServiceUrl as cleanUrl,
  cleanCloudServiceOrigin as cleanOrigin
} from '../../../shared/network/cloud-service-url'
import { resolvePushGatewayOrigin } from '../../runtime/push/push-gateway-origin'
import { getAppEnvironment, hasAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import { isDeviceManaged } from '../managed-policy/managed-policy-state'

export type OrcaCloudAuthConfig = {
  apiBaseUrl: string
  authorizeEndpoint: string
  sessionEndpoint: string
  refreshEndpoint: string
  capabilitiesEndpoint: string
  profileEndpoint: string
  orgEndpoint: string
  logoutEndpoint: string
  relayTokenEndpoint: string
  connectorTokenEndpoint: string
  relayDirectorUrl: string
  clientId: string
  scope: string
}

const DEFAULT_SCOPE = 'openid profile email offline_access'
const DEFAULT_CLIENT_ID = 'orca-desktop'

// Packaged main omits NODE_ENV; use packaged status to gate development auth overrides.
// No installed environment (a bare Node import) reads as unpackaged, as Electron's absent `app` did.
export function isPackagedOrcaBuild(): boolean {
  return hasAppEnvironment() && getAppEnvironment().isPackaged()
}

function endpoint(baseUrl: string, path: string): string {
  return new URL(path, `${baseUrl}/`).toString()
}

function pickEnv(primary: string | undefined, fallback: string | undefined): string | undefined {
  return primary?.trim() || fallback?.trim() || undefined
}

export function getOrcaCloudAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedOrcaBuild(),
  managed: boolean = isDeviceManaged()
): { configured: true; config: OrcaCloudAuthConfig } | { configured: false; setupMessage: string } {
  // Packaged managed builds ignore local env overrides so untrusted env vars cannot spoof cloud auth.
  const effectiveEnv: NodeJS.ProcessEnv = packaged && managed ? {} : env
  // Plain HTTP token endpoints are development-only.
  const allowLoopbackHttp = !packaged
  const cleanEndpointUrl = (value: string | undefined): string | null =>
    cleanUrl(value, allowLoopbackHttp)
  const configuredPerientLoginUrl = effectiveEnv.PERIENT_CLOUD_LOGIN_URL?.trim()
  const configuredApiBaseUrl = configuredPerientLoginUrl || effectiveEnv.ORCA_CLOUD_API_URL?.trim()
  const apiBaseUrl = configuredApiBaseUrl ? cleanEndpointUrl(configuredApiBaseUrl) : null
  const clientId =
    pickEnv(effectiveEnv.PERIENT_CLOUD_CLIENT_ID, effectiveEnv.ORCA_CLOUD_CLIENT_ID) ||
    (packaged || configuredPerientLoginUrl ? DEFAULT_CLIENT_ID : undefined)
  if (!apiBaseUrl || !clientId) {
    return {
      configured: false,
      setupMessage: 'Perient Cloud sign-in is not configured for this build.'
    }
  }

  const authBaseUrl =
    cleanEndpointUrl(
      pickEnv(effectiveEnv.PERIENT_CLOUD_AUTH_URL, effectiveEnv.ORCA_CLOUD_AUTH_URL)
    ) ?? apiBaseUrl
  const relayOriginInput = pickEnv(
    effectiveEnv.PERIENT_CLOUD_RELAY_URL,
    effectiveEnv.ORCA_RELAY_URL
  )
  return {
    configured: true,
    config: {
      apiBaseUrl,
      authorizeEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_AUTHORIZE_URL, effectiveEnv.ORCA_CLOUD_AUTHORIZE_URL)
        ) ?? endpoint(authBaseUrl, '/v1/desktop/auth/authorize'),
      sessionEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_SESSION_URL, effectiveEnv.ORCA_CLOUD_SESSION_URL)
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/session'),
      refreshEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_REFRESH_URL, effectiveEnv.ORCA_CLOUD_REFRESH_URL)
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/refresh'),
      capabilitiesEndpoint:
        cleanEndpointUrl(
          pickEnv(
            effectiveEnv.PERIENT_CLOUD_CAPABILITIES_URL,
            effectiveEnv.ORCA_CLOUD_CAPABILITIES_URL
          )
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/capabilities'),
      profileEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_PROFILE_URL, effectiveEnv.ORCA_CLOUD_PROFILE_URL)
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/profile'),
      orgEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_ORG_URL, effectiveEnv.ORCA_CLOUD_ORG_URL)
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/org'),
      logoutEndpoint:
        cleanEndpointUrl(
          pickEnv(effectiveEnv.PERIENT_CLOUD_LOGOUT_URL, effectiveEnv.ORCA_CLOUD_LOGOUT_URL)
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/logout'),
      relayTokenEndpoint:
        cleanEndpointUrl(
          pickEnv(
            effectiveEnv.PERIENT_CLOUD_RELAY_TOKEN_URL,
            effectiveEnv.ORCA_CLOUD_RELAY_TOKEN_URL
          )
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/relay-token'),
      connectorTokenEndpoint:
        cleanEndpointUrl(
          pickEnv(
            effectiveEnv.PERIENT_CLOUD_CONNECTOR_TOKEN_URL,
            effectiveEnv.ORCA_CLOUD_CONNECTOR_TOKEN_URL
          )
        ) ?? endpoint(apiBaseUrl, '/v1/desktop/auth/connector-token'),
      relayDirectorUrl: cleanOrigin(relayOriginInput, allowLoopbackHttp) ?? '',
      clientId,
      scope:
        pickEnv(effectiveEnv.PERIENT_CLOUD_AUTH_SCOPE, effectiveEnv.ORCA_CLOUD_AUTH_SCOPE) ??
        DEFAULT_SCOPE
    }
  }
}

/**
 * The Ceruden relay's director origin, used when no account sign-in is configured. Empty until the
 * relay is deployed; set it to the deployed director origin (for example
 * https://relay-director.celes.dev) so packaged builds pair phones over the relay out of the box.
 */
export const DEFAULT_HOST_KEY_RELAY_URL = ''

export type HostKeyRelayConfig = { relayOrigin: string; authConfig: OrcaCloudAuthConfig }

/**
 * Account-free relay: the host proves its own key to the relay (no sign-in). Used only when account
 * cloud auth is not configured. PERIENT_RELAY_URL overrides the built-in default, for self-hosting.
 */
export function getHostKeyRelayConfig(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedOrcaBuild(),
  managed: boolean = isDeviceManaged()
): HostKeyRelayConfig | null {
  // Managed packaged builds ignore env overrides here too, as getOrcaCloudAuthConfig does.
  const effectiveEnv: NodeJS.ProcessEnv = packaged && managed ? {} : env
  const relayOrigin = cleanOrigin(
    effectiveEnv.PERIENT_RELAY_URL?.trim() || DEFAULT_HOST_KEY_RELAY_URL || undefined,
    !packaged
  )
  if (!relayOrigin) {
    return null
  }
  const at = (path: string): string => endpoint(relayOrigin, path)
  return {
    relayOrigin,
    authConfig: {
      apiBaseUrl: relayOrigin,
      authorizeEndpoint: at('/v1/host/challenge'),
      sessionEndpoint: at('/v1/host/session'),
      refreshEndpoint: at('/v1/host/session'),
      capabilitiesEndpoint: '',
      profileEndpoint: '',
      orgEndpoint: '',
      logoutEndpoint: '',
      relayTokenEndpoint: at('/v1/desktop/auth/relay-token'),
      connectorTokenEndpoint: '',
      relayDirectorUrl: relayOrigin,
      clientId: 'ceruden-host',
      scope: ''
    }
  }
}

/** Host-key authentication keeps phone push available without a signed-in account. */
export function getOrcaPushGatewayUrl(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedOrcaBuild()
): string {
  return resolvePushGatewayOrigin(env, packaged)
}

export function allowsPlaintextOrcaCloudSession(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedOrcaBuild()
): boolean {
  return (
    env.ORCA_CLOUD_ALLOW_PLAINTEXT_SESSION === '1' && env.NODE_ENV !== 'production' && !packaged
  )
}

export function isOrcaCloudDevAuthEnabled(
  env: NodeJS.ProcessEnv = process.env,
  packaged: boolean = isPackagedOrcaBuild()
): boolean {
  return env.ORCA_CLOUD_DEV_AUTH === '1' && env.NODE_ENV !== 'production' && !packaged
}
