import type { IpcMainInvokeEvent } from 'electron'
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type {
  CerudenCloudSandbox,
  CerudenCloudStatus,
  CerudenHygieneAuditSummary,
  CerudenRunnerEntry,
  CerudenRunnerProbeResult,
  CerudenStudioSnapshotSummary
} from '../../../preload/api/ceruden-tools/ceruden-tools-api'
import { decodeCerudenPairingUri } from '../../../shared/cloud-sandbox'
import { parseSarifReport } from '../../security-hygiene/security-hygiene'
import type { IpcHandleListener, IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import { registerCerudenToolsHandlers } from './ceruden-tools-handlers'

vi.mock('electron', () => ({
  app: { once: vi.fn(), removeListener: vi.fn() }
}))

const dummyEvent = {} as unknown as IpcMainInvokeEvent
const disposers: (() => Promise<void>)[] = []
const tempDirs: string[] = []

afterEach(async () => {
  while (disposers.length > 0) {
    await disposers
      .pop()?.()
      .catch(() => undefined)
  }
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined)
    }
  }
})

function setupHarness(overrides: Parameters<typeof registerCerudenToolsHandlers>[1] = {}) {
  const handlers = new Map<string, IpcHandleListener>()
  const registrar: IpcHandleRegistrar = {
    handle: (channel, listener) => {
      handlers.set(channel, listener)
    }
  }
  const quitListeners = new Set<() => void>()
  const handle = registerCerudenToolsHandlers(registrar, {
    ...overrides,
    subscribeBeforeQuit: (listener) => {
      quitListeners.add(listener)
      return () => quitListeners.delete(listener)
    }
  })
  disposers.push(handle.dispose)
  return {
    invoke: async <T>(channel: string, ...args: unknown[]): Promise<T> => {
      const fn = handlers.get(channel)
      if (!fn) {
        throw new Error(`Missing handler for ${channel}`)
      }
      return (await fn(dummyEvent, ...args)) as T
    },
    triggerBeforeQuit: () => {
      for (const listener of Array.from(quitListeners)) {
        listener()
      }
    }
  }
}

describe('Ceruden CerudenToolsApi IPC namespaces', () => {
  it('supports runners catalog, live loopback probe, Colab notebook generation, and multi-model YAML', async () => {
    const fetchFn = vi.fn(async () => {
      return new Response(
        JSON.stringify({ models: [{ name: 'qwen2.5-coder:14b' }, { name: 'llama3.3:70b' }] }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    })
    const harness = setupHarness({ runnersFetchFn: fetchFn })

    const catalog = await harness.invoke<CerudenRunnerEntry[]>('ceruden-tools:runners:listCatalog')
    expect(catalog.map((r) => r.id)).toEqual(['ollama', 'lmstudio', 'vllm', 'llama-cpp'])

    const probed = await harness.invoke<CerudenRunnerProbeResult>('ceruden-tools:runners:probe', {
      id: 'ollama',
      baseUrl: 'http://127.0.0.1:11434/v1'
    })
    expect(probed.reachable).toBe(true)
    expect(probed.models).toEqual(['qwen2.5-coder:14b', 'llama3.3:70b'])

    const nb = await harness.invoke<{ filename: string; notebookJson: string }>(
      'ceruden-tools:runners:generateColabNotebook',
      { modelId: 'qwen2.5-coder:14b', quantization: 'Q4_K_M' }
    )
    expect(nb.filename).toBe('ceruden-colab-qwen2-5-coder-14b-q4-k-m.ipynb')
    const parsedNb = JSON.parse(nb.notebookJson) as {
      nbformat: number
      metadata: { ceruden: { quantization: string } }
    }
    expect(parsedNb.nbformat).toBe(4)
    expect(parsedNb.metadata.ceruden.quantization).toBe('Q4_K_M')

    const rendered = await harness.invoke<{ yaml: string }>(
      'ceruden-tools:runners:renderModelsYaml',
      {
        runnerId: 'vllm',
        baseUrl: 'http://127.0.0.1:8000/v1',
        modelIds: ['Qwen/Qwen2.5-Coder-32B', 'deepseek-ai/DeepSeek-R1']
      }
    )
    expect(rendered.yaml).toContain('Qwen/Qwen2.5-Coder-32B')
    expect(rendered.yaml).toContain('deepseek-ai/DeepSeek-R1')
  })

  it('runs security/IP hygiene audit and exports valid SARIF 2.1.0 for an authorized workspace', async () => {
    const workspaceDir = await mkdtemp(join(tmpdir(), 'ceruden-hygiene-'))
    tempDirs.push(workspaceDir)
    await writeFile(
      join(workspaceDir, 'index.html'),
      '<html><body><h1>Hello</h1></body></html>',
      'utf8'
    )
    await writeFile(
      join(workspaceDir, 'package.json'),
      JSON.stringify({ name: 'demo-app', version: '1.0.0', license: 'MIT' }),
      'utf8'
    )

    const harness = setupHarness({ authorizeWorkspacePath: async (p) => resolve(p) })
    const audit = await harness.invoke<CerudenHygieneAuditSummary>(
      'ceruden-tools:hygiene:runAudit',
      {
        workspacePath: workspaceDir
      }
    )
    expect(audit.scannedFiles).toBeGreaterThanOrEqual(2)
    expect(audit.checks.length).toBeGreaterThan(0)
    expect(audit.markdown).toContain('Brand & IP Hygiene Audit')

    const sarif = await harness.invoke<{ sarifJson: string; findingCount: number }>(
      'ceruden-tools:hygiene:exportSarif',
      { workspacePath: workspaceDir }
    )
    const parsedSarif = JSON.parse(sarif.sarifJson) as { version: string; runs: unknown[] }
    expect(parsedSarif.version).toBe('2.1.0')
    expect(parseSarifReport(parsedSarif, 'ceruden-hygiene').length).toBe(sarif.findingCount)
  })

  it('applies atomic studio patches with snapshot rollback, saves design rules, and blocks traversal/symlinks', async () => {
    const workspaceDir = await mkdtemp(join(tmpdir(), 'ceruden-studio-ws-'))
    const outsideDir = await mkdtemp(join(tmpdir(), 'ceruden-studio-out-'))
    tempDirs.push(workspaceDir, outsideDir)
    await mkdir(join(workspaceDir, 'src'), { recursive: true })
    const appFile = join(workspaceDir, 'src', 'App.tsx')
    await writeFile(appFile, 'export const Title = () => <h1>Old Title</h1>\n', 'utf8')
    const outsideSecret = join(outsideDir, 'secret.txt')
    await writeFile(outsideSecret, 'TOP_SECRET\n', 'utf8')
    await symlink(outsideSecret, join(workspaceDir, 'src', 'escape-link.txt'))

    const harness = setupHarness({
      authorizeWorkspacePath: async (p) => {
        const res = resolve(p)
        if (!res.startsWith(resolve(workspaceDir))) {
          throw new Error('Access denied: outside workspace.')
        }
        return res
      }
    })

    const patch = await harness.invoke<{
      applied: boolean
      snapshotId: string
      filePath: string
      diffPreview: string
    }>('ceruden-tools:studio:applySourcePatch', {
      workspacePath: workspaceDir,
      filePath: 'src/App.tsx',
      line: 1,
      search: 'Old Title',
      replace: 'Ceruden Studio'
    })
    expect(patch.applied).toBe(true)
    expect(patch.diffPreview).toContain('+ Ceruden Studio')
    expect(await readFile(appFile, 'utf8')).toContain('Ceruden Studio')

    const snaps = await harness.invoke<CerudenStudioSnapshotSummary[]>(
      'ceruden-tools:studio:listSnapshots',
      {
        workspacePath: workspaceDir
      }
    )
    expect(snaps).toHaveLength(1)
    expect(snaps[0]?.id).toBe(patch.snapshotId)

    const undone = await harness.invoke<{ restored: boolean; filePath: string }>(
      'ceruden-tools:studio:undoSourcePatch',
      { workspacePath: workspaceDir, snapshotId: patch.snapshotId }
    )
    expect(undone.restored).toBe(true)
    expect(await readFile(appFile, 'utf8')).toContain('Old Title')

    const saved = await harness.invoke<{ path: string; bytesWritten: number }>(
      'ceruden-tools:studio:saveDesignRules',
      { workspacePath: workspaceDir, rulesMarkdown: '# Ceruden Rules\n- AAA contrast\n' }
    )
    expect(saved.path).toContain('.ceruden/design-rules.md')
    expect(await readFile(saved.path, 'utf8')).toContain('AAA contrast')

    // Reject traversal and symlink escape!
    await expect(
      harness.invoke('ceruden-tools:studio:applySourcePatch', {
        workspacePath: workspaceDir,
        filePath: '../secret.txt',
        search: 'TOP',
        replace: 'LOW'
      })
    ).rejects.toThrow(/escapes authorized workspace/i)
    await expect(
      harness.invoke('ceruden-tools:studio:applySourcePatch', {
        workspacePath: workspaceDir,
        filePath: 'src/escape-link.txt',
        search: 'TOP',
        replace: 'LOW'
      })
    ).rejects.toThrow(/symlink/i)
  })

  it('promotes Canvas HTML/CSS into a Vite starter project and manages Ceruden Cloud sandboxes', async () => {
    const targetDir = await mkdtemp(join(tmpdir(), 'ceruden-vite-'))
    tempDirs.push(targetDir)
    const harness = setupHarness({ authorizeWorkspacePath: async (p) => resolve(p) })

    const vite = await harness.invoke<{ projectDir: string; filesWritten: readonly string[] }>(
      'ceruden-tools:canvas:promoteToVite',
      {
        targetDir,
        projectName: 'Ceruden Landing',
        html: '<section class="hero"><h1>Ceruden</h1></section>',
        css: '.hero { color: #0b4f8c; }'
      }
    )
    expect(vite.filesWritten).toEqual([
      'index.html',
      'package.json',
      'src/main.ts',
      'src/styles.css',
      'vite.config.ts'
    ])
    expect(await readFile(join(vite.projectDir, 'index.html'), 'utf8')).toContain('Ceruden')
    expect(await readFile(join(vite.projectDir, 'src', 'styles.css'), 'utf8')).toContain('#0b4f8c')

    const initial = await harness.invoke<CerudenCloudStatus>('ceruden-tools:cloud:getStatus')
    expect(initial.ready).toBe(true)
    expect(initial.activeCount).toBe(0)

    const sandbox = await harness.invoke<CerudenCloudSandbox>('ceruden-tools:cloud:createSandbox', {
      name: 'Cloud Build Box',
      provider: 'cloudflare',
      region: 'weur',
      repoUrl: 'https://github.com/eoinforker/ceruden'
    })
    expect(sandbox.pairingUri.startsWith('ceruden://pair?code=')).toBe(true)
    expect(decodeCerudenPairingUri(sandbox.pairingUri).provider).toBe('cloudflare')

    const stopped = await harness.invoke<{ stopped: boolean }>(
      'ceruden-tools:cloud:stopSandbox',
      sandbox.id
    )
    expect(stopped).toEqual({ stopped: true })
  })
})
