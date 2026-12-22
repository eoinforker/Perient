import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { runSecretsHygieneChecks } from '../security-hygiene/hygiene-secrets'
import {
  cerudenBaselinePath,
  legacyVoveoBaselinePath,
  loadVoveoScanBaseline,
  perientBaselinePath,
  saveVoveoScanBaseline,
  voveoBaselinePath
} from './scan-baseline'
import type { VoveoWorkspaceDesignScan } from './workspace-scan-types'

const tempDirs: string[] = []

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

function makeScanFixture(target: string, composite: number): VoveoWorkspaceDesignScan {
  return {
    scannedFiles: 4,
    cssTokens: { '--surface': '#f6f3ec' },
    rawHexDrift: [],
    tailwindArbitrary: [],
    missingAria: [],
    layoutRisks: [],
    placeholderCopy: [],
    contrastChecks: [],
    allFindings: [],
    baselineJury: {
      target,
      composite,
      passed: composite >= 8,
      blockers: [],
      lanes: [
        { lane: 'designer', weight: 0.25, score: composite, notes: 'Clean.' },
        { lane: 'critic', weight: 0.2, score: composite, notes: 'Clean.' },
        { lane: 'brand', weight: 0.2, score: composite, notes: 'Clean.' },
        { lane: 'accessibility', weight: 0.2, score: composite, notes: 'Clean.' },
        { lane: 'copy', weight: 0.15, score: composite, notes: 'Clean.' }
      ]
    }
  }
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })))
})

describe('scan-baseline .ceruden migration and legacy .perient/.voveo fallback', () => {
  it('writes baselines to .ceruden/baseline-scan.json without creating .voveo/', async () => {
    const ws = await makeTempDir('ceruden-baseline-write-')
    const scan = makeScanFixture('studio', 9.2)

    expect(voveoBaselinePath(ws)).toBe(cerudenBaselinePath(ws))
    expect(cerudenBaselinePath(ws)).toBe(path.join(ws, '.ceruden', 'baseline-scan.json'))
    expect(perientBaselinePath(ws)).toBe(path.join(ws, '.perient', 'baseline-scan.json'))
    expect(legacyVoveoBaselinePath(ws)).toBe(path.join(ws, '.voveo', 'baseline-scan.json'))

    const writtenPath = await saveVoveoScanBaseline(ws, scan)
    expect(writtenPath).toBe(cerudenBaselinePath(ws))

    const stat = await fs.stat(cerudenBaselinePath(ws))
    expect(stat.isFile()).toBe(true)
    await expect(fs.stat(path.join(ws, '.voveo'))).rejects.toMatchObject({ code: 'ENOENT' })

    const loaded = await loadVoveoScanBaseline(ws)
    expect(loaded?.baselineJury.target).toBe('studio')
    expect(loaded?.baselineJury.composite).toBe(9.2)
    expect(typeof loaded?.savedAt).toBe('number')
  })

  it('transparently falls back to legacy .voveo/baseline-scan.json when .perient/ does not exist', async () => {
    const ws = await makeTempDir('perient-baseline-legacy-')
    const legacyScan = makeScanFixture('legacy-workspace', 8.4)
    const legacyPath = legacyVoveoBaselinePath(ws)

    await fs.mkdir(path.dirname(legacyPath), { recursive: true })
    await fs.writeFile(
      legacyPath,
      JSON.stringify({ ...legacyScan, savedAt: 1_700_000_000 }),
      'utf8'
    )

    const loaded = await loadVoveoScanBaseline(ws)
    expect(loaded?.baselineJury.target).toBe('legacy-workspace')
    expect(loaded?.baselineJury.composite).toBe(8.4)
    expect(loaded?.savedAt).toBe(1_700_000_000)

    // Saving a new baseline migrates writes to .perient/ and takes precedence on subsequent reads.
    const nextScan = makeScanFixture('migrated-workspace', 9.5)
    await saveVoveoScanBaseline(ws, nextScan)

    const migrated = await loadVoveoScanBaseline(ws)
    expect(migrated?.baselineJury.target).toBe('migrated-workspace')
    expect(migrated?.baselineJury.composite).toBe(9.5)
  })

  it('does not mask a corrupt .perient/baseline-scan.json with stale legacy .voveo data', async () => {
    const ws = await makeTempDir('perient-baseline-corrupt-')
    const legacyPath = legacyVoveoBaselinePath(ws)
    const primaryPath = perientBaselinePath(ws)

    await fs.mkdir(path.dirname(legacyPath), { recursive: true })
    await fs.writeFile(legacyPath, JSON.stringify(makeScanFixture('stale', 8.1)), 'utf8')
    await fs.mkdir(path.dirname(primaryPath), { recursive: true })
    await fs.writeFile(primaryPath, '{not valid json', 'utf8')

    expect(await loadVoveoScanBaseline(ws)).toBeNull()
  })
})

describe('hygiene-secrets .perient and legacy .voveo gitignore checks', () => {
  async function checkLocalState(gitignore: string, setup?: (ws: string) => Promise<void>) {
    const ws = await makeTempDir('perient-hygiene-')
    await fs.writeFile(path.join(ws, '.gitignore'), gitignore, 'utf8')
    if (setup) {
      await setup(ws)
    }
    const canonical = await fs.realpath(ws)
    const checks = await runSecretsHygieneChecks({
      resolvedCwd: ws,
      canonicalCwd: canonical,
      files: [],
      rootNamesLower: new Map([['.gitignore', '.gitignore']]),
      includeTests: false
    })
    return checks.find((check) => check.id === 'secrets-voveo-state')
  }

  it('accepts .perient/, .perient-pairing, and legacy .voveo/ gitignore entries', async () => {
    expect((await checkLocalState('.perient/\n'))?.status).toBe('pass')
    expect((await checkLocalState('.perient-pairing\n.perient/security/\n'))?.status).toBe('pass')
    expect((await checkLocalState('.voveo/\n'))?.status).toBe('pass')
    expect((await checkLocalState('.voveo-pairing\n.voveo/security/\n'))?.status).toBe('pass')
  })

  it('fails when .perient or legacy .voveo pairing files exist unignored or world-readable', async () => {
    const unignoredPerient = await checkLocalState('.env\n', async (ws) => {
      await fs.writeFile(path.join(ws, '.perient-pairing'), '{}', { mode: 0o600 })
    })
    expect(unignoredPerient?.status).toBe('fail')
    expect(unignoredPerient?.locations).toContain('.perient-pairing')

    const unignoredLegacy = await checkLocalState('.perient/\n', async (ws) => {
      await fs.mkdir(path.join(ws, '.voveo'), { recursive: true })
      await fs.writeFile(path.join(ws, '.voveo', 'pairing.json'), '{}', { mode: 0o600 })
    })
    expect(unignoredLegacy?.status).toBe('fail')
    expect(unignoredLegacy?.locations).toContain('.voveo/pairing.json')

    if (process.platform !== 'win32') {
      const broadPerms = await checkLocalState(
        '.perient-pairing\n.perient/security/\n',
        async (ws) => {
          const pairingFile = path.join(ws, '.perient-pairing')
          await fs.writeFile(pairingFile, '{}', 'utf8')
          await fs.chmod(pairingFile, 0o644)
        }
      )
      expect(broadPerms?.status).toBe('fail')
      expect(broadPerms?.detail).toContain('0600')
    }
  })
})
