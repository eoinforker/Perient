import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readOmpMcpServers } from '../omp/omp-mcp-servers'
import {
  resolveOmpMcpConfigPath,
  syncCerudenMcpToOmp,
  translateCerudenServersToOmpConfig,
  type CerudenManagedMcpServer
} from './omp-mcp-sync'

const tempDirs: string[] = []

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()
    if (dir) {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined)
    }
  }
})

describe('omp-mcp-sync', () => {
  it('resolves project (.omp/mcp.json) and user (~/.omp/agent/mcp.json) paths', () => {
    expect(resolveOmpMcpConfigPath({ scope: 'project', workspaceDir: '/tmp/ceruden-proj' })).toBe(
      '/tmp/ceruden-proj/.omp/mcp.json'
    )
    expect(resolveOmpMcpConfigPath({ scope: 'user', homeDir: '/tmp/home', env: {} })).toBe(
      '/tmp/home/.omp/agent/mcp.json'
    )
    expect(
      resolveOmpMcpConfigPath({
        scope: 'user',
        homeDir: '/tmp/home',
        env: { PI_CODING_AGENT_DIR: '/tmp/custom-omp' }
      })
    ).toBe('/tmp/custom-omp/mcp.json')
    expect(() => resolveOmpMcpConfigPath({ scope: 'project', workspaceDir: 'relative' })).toThrow(
      /absolute/i
    )
  })

  it('redacts secret env vars and headers into ${VAR} refs or omits them without writing raw tokens', () => {
    const servers: CerudenManagedMcpServer[] = [
      {
        name: 'linear',
        command: 'npx',
        args: ['-y', '@ceruden/mcp-linear'],
        env: {
          LOG_LEVEL: 'info',
          LINEAR_API_KEY: 'sk-live-secret-token-value-123456',
          ALREADY_REF: '${EXISTING_SECRET}'
        }
      },
      {
        name: 'figma-remote',
        url: 'https://mcp.figma.example/v1',
        transport: 'http',
        headers: {
          Authorization: 'Bearer super-secret-bearer-token',
          'X-Workspace': 'design-systems'
        }
      },
      {
        name: 'bad name!',
        command: 'echo',
        args: ['hi']
      }
    ]

    const envRef = translateCerudenServersToOmpConfig(servers, { secretEnvMode: 'env-ref' })
    expect(envRef.skipped).toEqual([{ name: 'bad name!', reason: 'invalid_server_name' }])
    expect(envRef.redacted).toEqual([
      { server: 'linear', key: 'LINEAR_API_KEY' },
      { server: 'figma-remote', key: 'Authorization' }
    ])
    const serialized = JSON.stringify(envRef.config)
    expect(serialized).not.toContain('sk-live-secret-token-value-123456')
    expect(serialized).not.toContain('super-secret-bearer-token')
    expect(envRef.config.mcpServers.linear).toMatchObject({
      type: 'stdio',
      env: {
        LOG_LEVEL: 'info',
        LINEAR_API_KEY: '${LINEAR_API_KEY}',
        ALREADY_REF: '${EXISTING_SECRET}'
      }
    })
    expect(envRef.config.mcpServers['figma-remote']).toMatchObject({
      type: 'http',
      headers: {
        Authorization: '${CERUDEN_MCP_FIGMA_REMOTE_AUTHORIZATION}',
        'X-Workspace': 'design-systems'
      }
    })

    const omitted = translateCerudenServersToOmpConfig(servers, { secretEnvMode: 'omit' })
    expect(omitted.config.mcpServers.linear).toMatchObject({
      env: { LOG_LEVEL: 'info', ALREADY_REF: '${EXISTING_SECRET}' }
    })
    expect(omitted.config.mcpServers['figma-remote']).toMatchObject({
      headers: { 'X-Workspace': 'design-systems' }
    })
  })

  it('atomically syncs mcp.json, preserves user entries, prunes stale Ceruden entries, and loads in omp', async () => {
    const workspaceDir = await mkdtemp(join(tmpdir(), 'ceruden-omp-sync-'))
    const agentDir = await mkdtemp(join(tmpdir(), 'ceruden-omp-agent-'))
    tempDirs.push(workspaceDir, agentDir)

    await mkdir(join(workspaceDir, '.omp'), { recursive: true })
    await writeFile(
      join(workspaceDir, '.omp', 'mcp.json'),
      JSON.stringify({
        mcpServers: {
          'user-local': { type: 'stdio', command: 'node', args: ['local.js'] },
          'stale-ceruden': {
            type: 'stdio',
            command: 'npx',
            args: ['old'],
            managedBy: 'ceruden'
          }
        }
      }),
      'utf8'
    )

    const result = await syncCerudenMcpToOmp(
      [
        {
          name: 'ceruden-docs',
          command: 'npx',
          args: ['-y', '@ceruden/docs-mcp'],
          env: { DOCS_API_TOKEN: 'secret-token-should-not-hit-disk', REGION: 'eu' }
        },
        {
          name: 'user-local',
          command: 'npx',
          args: ['should-not-overwrite-user']
        },
        {
          name: 'paused-tool',
          url: 'https://paused.example/mcp',
          transport: 'http',
          enabled: false
        }
      ],
      { scope: 'project', workspaceDir }
    )

    expect(result.serverNames).toEqual(['ceruden-docs', 'paused-tool', 'user-local'])
    const rawText = await readFile(result.path, 'utf8')
    expect(rawText).not.toContain('secret-token-should-not-hit-disk')
    const parsed = JSON.parse(rawText) as {
      mcpServers: Record<string, { command?: string }>
      disabledServers?: string[]
    }
    expect(parsed.mcpServers['user-local']?.command).toBe('node')
    expect(parsed.mcpServers['stale-ceruden']).toBeUndefined()
    expect(parsed.disabledServers).toEqual(['paused-tool'])

    // End-to-end verification: omp's native loader parses our synced .omp/mcp.json!
    const loadedByOmp = await readOmpMcpServers({
      cwd: workspaceDir,
      env: { PI_CODING_AGENT_DIR: agentDir, DOCS_API_TOKEN: 'runtime-injected' },
      version: '18.12.6'
    })
    expect(loadedByOmp.map((server) => server.name).sort()).toEqual(['ceruden-docs', 'user-local'])
  })

  it('refuses to follow or overwrite a symlinked mcp.json', async () => {
    const workspaceDir = await mkdtemp(join(tmpdir(), 'ceruden-omp-symlink-'))
    const outsideFile = join(workspaceDir, 'outside.json')
    tempDirs.push(workspaceDir)
    await writeFile(outsideFile, '{"mcpServers":{}}', 'utf8')
    await mkdir(join(workspaceDir, '.omp'), { recursive: true })
    await symlink(outsideFile, join(workspaceDir, '.omp', 'mcp.json'))

    await expect(
      syncCerudenMcpToOmp([{ name: 'demo', command: 'echo', args: ['ok'] }], {
        scope: 'project',
        workspaceDir
      })
    ).rejects.toThrow(/symlink/i)
  })
})
