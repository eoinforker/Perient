import { afterEach, describe, expect, it } from 'vitest'
import { installFakeAppEnvironment } from '../../../../config/scripts/test-runtime/environment/vitest-host-ports-setup'
import { hasAppEnvironment } from '../../../shared/app-lifecycle/app-environment'
import {
  allowsPlaintextOrcaCloudSession,
  getOrcaCloudAuthConfig,
  getOrcaPushGatewayUrl,
  isOrcaCloudDevAuthEnabled
} from './profile-cloud-auth-config'

const DEV_OVERRIDES = {
  ORCA_CLOUD_API_URL: 'http://127.0.0.1:8787',
  ORCA_CLOUD_CLIENT_ID: 'local-client',
  ORCA_CLOUD_DEV_AUTH: '1',
  ORCA_CLOUD_ALLOW_PLAINTEXT_SESSION: '1'
}

describe('Ceruden cloud auth config read from the installed app environment', () => {
  afterEach(() => installFakeAppEnvironment())

  it('refuses dev auth, plaintext sessions, HTTP endpoints, and defaults to unconfigured in a packaged host', () => {
    installFakeAppEnvironment({ isPackaged: () => true })

    expect(isOrcaCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(false)
    expect(allowsPlaintextOrcaCloudSession(DEV_OVERRIDES)).toBe(false)
    expect(getOrcaCloudAuthConfig(DEV_OVERRIDES)).toEqual({
      configured: false,
      setupMessage: 'Ceruden Cloud sign-in is not configured for this build.'
    })
    expect(getOrcaPushGatewayUrl({ ORCA_PUSH_GATEWAY_URL: 'http://127.0.0.1:9000' })).toBe('')
    expect(getOrcaPushGatewayUrl({})).toBe('')
    expect(getOrcaCloudAuthConfig({})).toEqual({
      configured: false,
      setupMessage: 'Ceruden Cloud sign-in is not configured for this build.'
    })
    expect(
      getOrcaCloudAuthConfig({
        PERIENT_CLOUD_LOGIN_URL: 'https://login.perient.example',
        PERIENT_CLOUD_RELAY_URL: 'https://relay.perient.example'
      })
    ).toMatchObject({
      configured: true,
      config: {
        apiBaseUrl: 'https://login.perient.example',
        relayDirectorUrl: 'https://relay.perient.example',
        clientId: 'orca-desktop'
      }
    })
    expect(
      getOrcaPushGatewayUrl({ PERIENT_PUSH_GATEWAY_URL: 'https://push.perient.example' })
    ).toBe('https://push.perient.example')
  })

  it('allows the dev overrides in an unpackaged host', () => {
    installFakeAppEnvironment({ isPackaged: () => false })

    expect(isOrcaCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(true)
    expect(allowsPlaintextOrcaCloudSession(DEV_OVERRIDES)).toBe(true)
    expect(getOrcaCloudAuthConfig(DEV_OVERRIDES)).toMatchObject({
      configured: true,
      config: {
        apiBaseUrl: 'http://127.0.0.1:8787',
        relayDirectorUrl: '',
        clientId: 'local-client'
      }
    })
    expect(getOrcaCloudAuthConfig({})).toMatchObject({ configured: false })
  })

  it('ignores PERIENT_CLOUD_* and ORCA_CLOUD_* env overrides in a packaged managed host', () => {
    installFakeAppEnvironment({ isPackaged: () => true })

    expect(
      getOrcaCloudAuthConfig(
        {
          PERIENT_CLOUD_LOGIN_URL: 'https://spoofed.example.com',
          ORCA_CLOUD_API_URL: 'https://spoofed.example.com',
          ORCA_CLOUD_CLIENT_ID: 'spoofed-client'
        },
        true,
        true
      )
    ).toEqual({
      configured: false,
      setupMessage: 'Ceruden Cloud sign-in is not configured for this build.'
    })
  })

  it('reads as unpackaged when no app environment is installed, as a bare Node import did', () => {
    // Test setup installs a fake environment, and there is no uninstall API.
    Reflect.deleteProperty(globalThis, Symbol.for('orca.host.appEnvironment'))
    expect(hasAppEnvironment()).toBe(false)

    expect(isOrcaCloudDevAuthEnabled(DEV_OVERRIDES)).toBe(true)
    expect(getOrcaCloudAuthConfig({})).toMatchObject({ configured: false })
  })
})
