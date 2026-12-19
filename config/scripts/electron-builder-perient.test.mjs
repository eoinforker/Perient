import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse as parseYaml } from 'yaml'

const require = createRequire(import.meta.url)
const REPO_ROOT = resolve(import.meta.dirname, '../..')
const BUILDER_CONFIG_PATH = require.resolve('../electron-builder.config.cjs')
const CASK_PATH = resolve(REPO_ROOT, 'Casks/ceruden.rb')
const WORKFLOW_PATH = resolve(REPO_ROOT, '.github/workflows/perient-release.yml')

const MANAGED_ENV_KEYS = [
  'ORCA_MAC_RELEASE',
  'PERIENT_MAC_RELEASE',
  'ORCA_MAC_HOURLY',
  'ORCA_MAC_ADHOC',
  'ORCA_WIN_HOURLY',
  'ORCA_WIN_ADHOC',
  'ORCA_LINUX_HOURLY',
  'ORCA_LINUX_ADHOC',
  'ORCA_LINUX_ARM64_RELEASE',
  'ORCA_WINDOWS_ARM64_BUILD',
  'ORCA_HOURLY_BUILD_VERSION',
  'ORCA_ADHOC_BUILD_VERSION',
  'PERIENT_MAC_TEAM_ID',
  'PERIENT_ALLOW_UNSIGNED',
  'PERIENT_DEV_RELEASE_REPO',
  'PERIENT_WIN_PUBLISHER_NAME',
  'WIN_CSC_LINK',
  'CSC_LINK'
]

function loadBuilderConfig(overrides = {}) {
  const saved = new Map()
  for (const key of MANAGED_ENV_KEYS) {
    saved.set(key, process.env[key])
    delete process.env[key]
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) {
      process.env[key] = value
    }
  }
  delete require.cache[BUILDER_CONFIG_PATH]
  try {
    return require(BUILDER_CONFIG_PATH)
  } finally {
    delete require.cache[BUILDER_CONFIG_PATH]
    for (const [key, value] of saved.entries()) {
      if (value === undefined) {
        delete process.env[key]
      } else {
        process.env[key] = value
      }
    }
  }
}

describe('Ceruden desktop packaging & release hardening', () => {
  it('removes hardcoded Stably/Orca team ID and dev repos from electron-builder config source', () => {
    const source = readFileSync(BUILDER_CONFIG_PATH, 'utf8')
    expect(source).not.toContain('6CX3WHS9HZ')
    expect(source).not.toContain("'orca-hourly'")
    expect(source).not.toContain("'orca-adhoc'")
  })

  it('emits consistent ceruden-* artifact names across macOS, Windows, and Linux', () => {
    const defaultConfig = loadBuilderConfig()
    expect(defaultConfig.appId).toBe('com.ceruden.app')
    expect(defaultConfig.productName).toBe('Ceruden')
    expect(defaultConfig.mac.artifactName).toBe('ceruden-macos-${arch}.${ext}')
    expect(defaultConfig.dmg.artifactName).toBe('ceruden-macos-${arch}.${ext}')
    expect(defaultConfig.nsis.artifactName).toBe('ceruden-windows-setup.${ext}')
    expect(defaultConfig.appImage.artifactName).toBe('ceruden-linux.${ext}')
    expect(defaultConfig.deb.packageName).toBe('ceruden')
    expect(defaultConfig.deb.artifactName).toBe('ceruden_${version}_${arch}.${ext}')
    expect(defaultConfig.rpm.packageName).toBe('ceruden')
    expect(defaultConfig.rpm.artifactName).toBe('ceruden-${version}.${arch}.${ext}')
    expect(defaultConfig.mac.extraResources).toContainEqual({
      from: 'resources/darwin/bin/orca',
      to: 'bin/ceruden'
    })

    const arm64Config = loadBuilderConfig({
      ORCA_WINDOWS_ARM64_BUILD: '1',
      ORCA_LINUX_ARM64_RELEASE: '1'
    })
    expect(arm64Config.nsis.artifactName).toBe('ceruden-windows-setup-arm64.${ext}')
    expect(arm64Config.appImage.artifactName).toBe('ceruden-linux-arm64.${ext}')
  })

  it('fails closed on macOS release builds when PERIENT_MAC_TEAM_ID is unset', () => {
    expect(() => loadBuilderConfig({ ORCA_MAC_RELEASE: '1' })).toThrow(/PERIENT_MAC_TEAM_ID/)
    expect(() =>
      loadBuilderConfig({ PERIENT_MAC_RELEASE: '1', PERIENT_MAC_TEAM_ID: '   ' })
    ).toThrow(/PERIENT_MAC_TEAM_ID/)
  })

  it('enables signing/notarization when PERIENT_MAC_TEAM_ID is set and allows explicit unsigned builds', () => {
    const signedConfig = loadBuilderConfig({
      ORCA_MAC_RELEASE: '1',
      PERIENT_MAC_TEAM_ID: 'TESTTEAM99'
    })
    expect(signedConfig.forceCodeSigning).toBe(true)
    expect(signedConfig.mac.hardenedRuntime).toBe(true)
    expect(signedConfig.mac.notarize).toBe(true)
    expect(typeof signedConfig.mac.sign).toBe('string')

    const unsignedConfig = loadBuilderConfig({
      ORCA_MAC_RELEASE: '1',
      PERIENT_ALLOW_UNSIGNED: '1'
    })
    expect(unsignedConfig.forceCodeSigning).toBe(false)
    expect(unsignedConfig.mac.hardenedRuntime).toBe(false)
    expect(unsignedConfig.mac.notarize).toBe(false)
    expect(unsignedConfig.mac.identity).toBeNull()
    expect(unsignedConfig.mac.sign).toBeUndefined()
    expect(unsignedConfig.win.verifyUpdateCodeSignature).toBe(false)
    expect(unsignedConfig.win.signtoolOptions.publisherName).toBeUndefined()
  })

  it('uses native Windows signtool when WIN_CSC_LINK is configured', () => {
    const cscConfig = loadBuilderConfig({
      WIN_CSC_LINK: 'base64-cert-placeholder'
    })
    expect(cscConfig.win.signtoolOptions.sign).toBeUndefined()
    expect(cscConfig.win.signtoolOptions.publisherName).toBeUndefined()

    const cscWithPublisher = loadBuilderConfig({
      WIN_CSC_LINK: 'base64-cert-placeholder',
      PERIENT_WIN_PUBLISHER_NAME: 'Ceruden OSS'
    })
    expect(cscWithPublisher.win.signtoolOptions.sign).toBeUndefined()
    expect(cscWithPublisher.win.signtoolOptions.publisherName).toEqual(['Ceruden OSS'])
  })

  it('never targets upstream orca-hourly/orca-adhoc for dev channels and keeps releases draft by default', () => {
    const releaseConfig = loadBuilderConfig()
    expect(releaseConfig.publish).toMatchObject({
      provider: 'github',
      owner: 'eoinforker',
      repo: 'ceruden',
      releaseType: 'draft'
    })

    const hourlyConfig = loadBuilderConfig({
      ORCA_LINUX_HOURLY: '1',
      ORCA_HOURLY_BUILD_VERSION: '0.1.0-hourly.202612190100'
    })
    expect(hourlyConfig.publish).toMatchObject({
      owner: 'eoinforker',
      repo: 'ceruden',
      releaseType: 'prerelease'
    })

    const customDevRepoConfig = loadBuilderConfig({
      ORCA_WIN_ADHOC: '1',
      ORCA_ADHOC_BUILD_VERSION: '0.1.0-adhoc.20261219010000',
      PERIENT_DEV_RELEASE_REPO: 'ceruden-nightly'
    })
    expect(customDevRepoConfig.publish).toMatchObject({
      owner: 'eoinforker',
      repo: 'ceruden-nightly',
      releaseType: 'prerelease'
    })
  })

  it('ships a clean Homebrew cask pointing at eoinforker/ceruden and com.ceruden.app', () => {
    const cask = readFileSync(CASK_PATH, 'utf8')
    expect(cask).toContain('cask "ceruden" do')
    expect(cask).toContain(
      'url "https://github.com/eoinforker/ceruden/releases/download/v#{version}/ceruden-macos-#{arch}.dmg"'
    )
    expect(cask).toContain('name "Ceruden"')
    expect(cask).toContain('app "Ceruden.app"')
    expect(cask).toContain('binary "#{appdir}/Ceruden.app/Contents/Resources/bin/ceruden"')
    expect(cask).toContain('~/Library/Preferences/com.ceruden.app.plist')
    expect(cask).not.toContain('stablyai')
    expect(cask).not.toContain('6CX3WHS9HZ')
  })

  it('ships a valid, fail-closed GitHub Actions release workflow publishing draft releases', () => {
    const workflowText = readFileSync(WORKFLOW_PATH, 'utf8')
    const workflow = parseYaml(workflowText)
    expect(workflow.on.push.tags).toEqual(['v*'])
    expect(workflow.on.workflow_dispatch.inputs).toHaveProperty('release_tag')
    expect(workflow.on.workflow_dispatch.inputs).toHaveProperty('allow_unsigned')
    expect(workflow.jobs).toHaveProperty('preflight')
    expect(workflow.jobs).toHaveProperty('build-macos')
    expect(workflow.jobs).toHaveProperty('build-windows')
    expect(workflow.jobs).toHaveProperty('build-linux')
    expect(workflow.jobs).toHaveProperty('publish-draft-release')
    expect(workflow.jobs['build-macos'].strategy.matrix.include).toEqual([
      { arch: 'arm64', runner: 'macos-14' },
      { arch: 'x64', runner: 'macos-15-intel' }
    ])
    expect(workflow.jobs['build-windows']['runs-on']).toBe('windows-latest')
    expect(workflow.jobs['build-linux']['runs-on']).toBe('ubuntu-latest')
    expect(workflowText).toContain('PERIENT_MAC_TEAM_ID')
    expect(workflowText).toContain('APPLE_API_KEY')
    expect(workflowText).toContain('APPLE_API_KEY_ID')
    expect(workflowText).toContain('APPLE_API_ISSUER')
    expect(workflowText).toContain('WIN_CSC_LINK')
    expect(workflowText).toContain('WIN_CSC_KEY_PASSWORD')
    expect(workflowText).toContain('SHA256SUMS.txt')
    expect(workflowText).toContain('latest-mac.yml')
    expect(workflowText).toContain('latest.yml')
    expect(workflowText).toContain('latest-linux.yml')
    expect(workflowText).toContain('--draft')
    expect(workflowText).not.toContain('6CX3WHS9HZ')
  })
})
