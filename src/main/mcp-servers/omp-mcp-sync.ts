// Clean-room MIT helper exporting Ceruden's managed MCP server pool to omp's native mcp.json
// (.omp/mcp.json or ~/.omp/agent/mcp.json) with secret-env redaction and atomic writes.

import { randomBytes } from 'node:crypto'
import { chmod, lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { BOT_TOOL_NAME_PATTERN, type BotToolServer } from '../../shared/bot-tools'
import { redactSecretLike } from '../../shared/crash-reporting/crash-report-redaction'
import { ompAgentDir, ompDefaultAgentDir } from '../omp/omp-mcp-servers'
import { readHostEntries } from './mcp-host-list'
import { mcpHostListFolder } from './mcp-host-list-folder'

export type OmpMcpStdioServerConfig = {
  readonly type: 'stdio'
  readonly command: string
  readonly args: readonly string[]
  readonly env?: Readonly<Record<string, string>>
  readonly enabled?: boolean
  readonly managedBy?: 'ceruden'
}

export type OmpMcpHttpServerConfig = {
  readonly type: 'http' | 'sse'
  readonly url: string
  readonly headers?: Readonly<Record<string, string>>
  readonly enabled?: boolean
  readonly managedBy?: 'ceruden'
}

export type OmpMcpServerConfig = OmpMcpStdioServerConfig | OmpMcpHttpServerConfig
export type OmpMcpConfigFile = {
  readonly mcpServers: Record<string, OmpMcpServerConfig>
  readonly disabledServers?: readonly string[]
}
export type CerudenManagedMcpServer =
  | (Omit<Extract<BotToolServer, { url: string }>, 'transport'> & {
      readonly transport?: 'http' | 'sse'
      readonly enabled?: boolean
    })
  | (Extract<BotToolServer, { command: string }> & { readonly enabled?: boolean })
export type OmpMcpSecretEnvMode = 'env-ref' | 'omit'
export type OmpMcpRedactionRecord = { readonly server: string; readonly key: string }
export type OmpMcpSkipRecord = { readonly name: string; readonly reason: string }
export type OmpMcpTranslateResult = {
  readonly config: OmpMcpConfigFile
  readonly redacted: readonly OmpMcpRedactionRecord[]
  readonly skipped: readonly OmpMcpSkipRecord[]
}
export type OmpMcpPathOptions = {
  readonly scope: 'user' | 'project'
  readonly workspaceDir?: string
  readonly homeDir?: string
  readonly env?: Readonly<Record<string, string | undefined>>
}
export type OmpMcpSyncOptions = OmpMcpPathOptions & {
  readonly secretEnvMode?: OmpMcpSecretEnvMode
  readonly preserveUserEntries?: boolean
}
export type OmpMcpSyncResult = {
  readonly path: string
  readonly serverNames: readonly string[]
  readonly redacted: readonly OmpMcpRedactionRecord[]
  readonly skipped: readonly OmpMcpSkipRecord[]
  readonly bytesWritten: number
}

const ENV_REF_RE = /^\$\{[A-Za-z_][A-Za-z0-9_]*(?::-[^}]*)?\}$/
const SECRET_KEY_RE =
  /(?:^|_|-)(?:TOKEN|SECRET|KEY|PASSWORD|PASSWD|PWD|CREDENTIAL|AUTH|AUTHORIZATION|BEARER|PRIVATE|COOKIE|SESSION|PAT|JWT|SIGNING|APIKEY|PASSPHRASE)(?:$|_|-)/i
const SENSITIVE_HEADER_RE =
  /^(?:authorization|proxy-authorization|cookie|set-cookie|x-api-key|api-key)$/i
const RAW_SECRET_PREFIX_RE =
  /^(?:Bearer\s+\S+|Basic\s+\S+|sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{16,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|-----BEGIN\b)/i
const SAFE_ENV_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const isSecretEnvKey = (key: string): boolean => SECRET_KEY_RE.test(key)

export function looksLikeSecretValue(value: string): boolean {
  const trimmed = value.trim()
  return (
    trimmed.length > 0 &&
    !ENV_REF_RE.test(trimmed) &&
    (RAW_SECRET_PREFIX_RE.test(trimmed) || redactSecretLike(trimmed) !== trimmed)
  )
}

function toEnvRefIdentifier(serverName: string, key: string): string {
  const clean = `${serverName}_${key}`
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return `CERUDEN_MCP_${clean || 'SECRET'}`
}

function sanitizeStringMap(
  serverName: string,
  raw: Readonly<Record<string, string>> | undefined,
  kind: 'env' | 'headers',
  mode: OmpMcpSecretEnvMode,
  redacted: OmpMcpRedactionRecord[]
): Record<string, string> | undefined {
  if (!raw) {
    return undefined
  }
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== 'string' || value.includes('\0')) {
      continue
    }
    if (
      kind === 'env' ? !SAFE_ENV_NAME_RE.test(key) : /[\0\r\n]/.test(key) || /[\r\n]/.test(value)
    ) {
      continue
    }
    const trimmed = value.trim()
    if (ENV_REF_RE.test(trimmed)) {
      out[key] = trimmed
      continue
    }
    const sensitive =
      (kind === 'headers' && SENSITIVE_HEADER_RE.test(key)) ||
      isSecretEnvKey(key) ||
      looksLikeSecretValue(value)
    if (sensitive) {
      redacted.push({ server: serverName, key })
      if (mode === 'env-ref') {
        out[key] = kind === 'env' ? `\${${key}}` : `\${${toEnvRefIdentifier(serverName, key)}}`
      }
      continue
    }
    out[key] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}

/** Resolves omp's native mcp.json target path for project (.omp/mcp.json) or user (~/.omp/agent/mcp.json) scope. */
export function resolveOmpMcpConfigPath(options: OmpMcpPathOptions): string {
  if (options.scope === 'project') {
    if (!options.workspaceDir || !isAbsolute(options.workspaceDir)) {
      throw new Error('Project scope omp MCP sync requires an absolute workspaceDir.')
    }
    return join(resolve(options.workspaceDir), '.omp', 'mcp.json')
  }
  const definedEnv = Object.fromEntries(
    Object.entries(options.env ?? process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined
    )
  )
  const agentDir =
    ompAgentDir(definedEnv) ?? ompDefaultAgentDir(options.homeDir ?? homedir(), definedEnv)
  return join(agentDir, 'mcp.json')
}

/** Translates Ceruden managed MCP definitions into omp's native mcp.json shape with secret redaction. */
export function translateCerudenServersToOmpConfig(
  servers: readonly CerudenManagedMcpServer[],
  options: { readonly secretEnvMode?: OmpMcpSecretEnvMode } = {}
): OmpMcpTranslateResult {
  const mode: OmpMcpSecretEnvMode = options.secretEnvMode ?? 'env-ref'
  const mcpServers: Record<string, OmpMcpServerConfig> = {}
  const disabledServers: string[] = []
  const redacted: OmpMcpRedactionRecord[] = []
  const skipped: OmpMcpSkipRecord[] = []

  for (const server of servers) {
    if (!BOT_TOOL_NAME_PATTERN.test(server.name)) {
      skipped.push({ name: server.name, reason: 'invalid_server_name' })
      continue
    }
    const enabled = server.enabled !== false
    if (!enabled) {
      disabledServers.push(server.name)
    }
    if ('url' in server) {
      let parsed: URL
      try {
        parsed = new URL(server.url)
      } catch {
        skipped.push({ name: server.name, reason: 'invalid_url' })
        continue
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        skipped.push({ name: server.name, reason: 'unsupported_url_scheme' })
        continue
      }
      const headers = sanitizeStringMap(server.name, server.headers, 'headers', mode, redacted)
      mcpServers[server.name] = {
        type: server.transport === 'sse' ? 'sse' : 'http',
        url: server.url,
        ...(headers ? { headers } : {}),
        enabled,
        managedBy: 'ceruden'
      }
    } else {
      const command = server.command.trim()
      if (command.length === 0 || /[\0\r\n]/.test(command)) {
        skipped.push({ name: server.name, reason: 'invalid_command' })
        continue
      }
      const env = sanitizeStringMap(server.name, server.env, 'env', mode, redacted)
      mcpServers[server.name] = {
        type: 'stdio',
        command,
        args: server.args.filter((arg) => typeof arg === 'string' && !arg.includes('\0')),
        ...(env ? { env } : {}),
        enabled,
        managedBy: 'ceruden'
      }
    }
  }
  return {
    config: { mcpServers, ...(disabledServers.length > 0 ? { disabledServers } : {}) },
    redacted,
    skipped
  }
}

/** Merges Ceruden-managed entries into an existing omp mcp.json while preserving user-defined entries. */
export function mergeOmpMcpConfig(
  existingRaw: Record<string, unknown> | null,
  managed: OmpMcpConfigFile,
  preserveUserEntries = true
): OmpMcpConfigFile {
  const existingServers =
    preserveUserEntries && existingRaw && isPlainObject(existingRaw.mcpServers)
      ? existingRaw.mcpServers
      : {}
  const mergedServers: Record<string, OmpMcpServerConfig> = {}
  const preserved = new Set<string>()
  for (const [name, entry] of Object.entries(existingServers)) {
    if (isPlainObject(entry) && entry.managedBy !== 'ceruden') {
      mergedServers[name] = entry as OmpMcpServerConfig
      preserved.add(name)
    }
  }
  for (const [name, entry] of Object.entries(managed.mcpServers)) {
    if (!preserved.has(name)) {
      mergedServers[name] = entry
    }
  }
  const existingDisabled =
    preserveUserEntries && existingRaw && Array.isArray(existingRaw.disabledServers)
      ? existingRaw.disabledServers.filter((item): item is string => typeof item === 'string')
      : []
  const managedNames = new Set(Object.keys(managed.mcpServers))
  const disabledSet = new Set<string>([
    ...existingDisabled.filter((name) => !managedNames.has(name) || preserved.has(name)),
    ...(managed.disabledServers ?? []).filter((name) => !preserved.has(name))
  ])
  return {
    mcpServers: mergedServers,
    ...(disabledSet.size > 0 ? { disabledServers: [...disabledSet].sort() } : {})
  }
}

async function atomicWriteJsonFile(targetPath: string, content: string): Promise<void> {
  await mkdir(dirname(targetPath), { recursive: true, mode: 0o700 })
  const existing = await lstat(targetPath).catch(() => null)
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error('Refusing to overwrite symlink or non-regular omp mcp.json file.')
  }
  const tmpPath = `${targetPath}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`
  try {
    await writeFile(tmpPath, content, { encoding: 'utf8', mode: 0o600, flag: 'wx' })
    if (process.platform !== 'win32') {
      await chmod(tmpPath, 0o600)
    }
    await rename(tmpPath, targetPath)
  } finally {
    await rm(tmpPath, { force: true }).catch(() => {})
  }
}

/** Translates and atomically writes Ceruden's managed MCP server pool to omp's native mcp.json. */
export async function syncCerudenMcpToOmp(
  servers: readonly CerudenManagedMcpServer[],
  options: OmpMcpSyncOptions
): Promise<OmpMcpSyncResult> {
  const targetPath = resolveOmpMcpConfigPath(options)
  const translated = translateCerudenServersToOmpConfig(servers, options)
  let existingRaw: Record<string, unknown> | null = null
  const existingStat = await lstat(targetPath).catch(() => null)
  if (existingStat) {
    if (existingStat.isSymbolicLink() || !existingStat.isFile()) {
      throw new Error('Refusing to read or overwrite symlinked omp mcp.json.')
    }
    try {
      const parsed = JSON.parse(await readFile(targetPath, 'utf8')) as unknown
      existingRaw = isPlainObject(parsed) ? parsed : null
    } catch {
      existingRaw = null
    }
  }
  const merged = mergeOmpMcpConfig(
    existingRaw,
    translated.config,
    options.preserveUserEntries ?? true
  )
  const serialized = `${JSON.stringify(merged, null, 2)}\n`
  await atomicWriteJsonFile(targetPath, serialized)
  return {
    path: targetPath,
    serverNames: Object.keys(merged.mcpServers).sort(),
    redacted: translated.redacted,
    skipped: translated.skipped,
    bytesWritten: Buffer.byteLength(serialized, 'utf8')
  }
}

/** Reads Ceruden's host MCP list and exports it to omp's native mcp.json. */
export async function syncHostMcpListToOmp(
  options: OmpMcpSyncOptions,
  folder: string = mcpHostListFolder()
): Promise<OmpMcpSyncResult> {
  const { entries } = await readHostEntries(folder)
  return syncCerudenMcpToOmp(
    entries.map((entry) => entry.server),
    options
  )
}
