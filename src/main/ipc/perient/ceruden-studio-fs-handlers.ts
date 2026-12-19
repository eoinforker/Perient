// Clean-room MIT IPC handlers for Ceruden Studio atomic source patches, non-git snapshot rollback,
// design-rules persistence, and Canvas-to-Vite scaffolding with canonical workspace containment.
import { randomBytes, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import type { CerudenStudioSnapshotSummary } from '../../../preload/api/perient/perient-tools-api'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import { registerCerudenCanvasFsHandlers } from './ceruden-canvas-fs-handlers'

export type WorkspacePathAuthorizer = (workspacePath: string) => Promise<string>

const MAX_SOURCE_BYTES = 2 * 1024 * 1024
const MAX_RULES_BYTES = 512 * 1024
const MAX_SNAPSHOTS_PER_WORKSPACE = 100
const SNAPSHOT_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/

type StoredSnapshot = {
  readonly id: string
  readonly filePath: string
  readonly previousContent: string
  readonly createdAt: number
  readonly summary: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function isStrictlyWithin(candidate: string, root: string): boolean {
  const rel = relative(root, candidate)
  return rel.length > 0 && !rel.startsWith('..') && !isAbsolute(rel)
}

const isWithinOrEqual = (candidate: string, root: string): boolean =>
  candidate === root || isStrictlyWithin(candidate, root)

/** Validates an absolute directory path via `authorizeWorkspacePath` and canonical `realpath`. */
export async function resolveValidatedWorkspaceDir(
  rawPath: string,
  authorizeWorkspacePath: WorkspacePathAuthorizer
): Promise<string> {
  const trimmed = rawPath.trim()
  if (trimmed.length === 0 || trimmed.includes('\0') || !isAbsolute(trimmed)) {
    throw new Error('Workspace path must be a non-empty absolute directory path.')
  }
  const authorized = await authorizeWorkspacePath(trimmed)
  let canonicalDir: string
  let info: Awaited<ReturnType<typeof stat>>
  try {
    canonicalDir = await realpath(authorized)
    info = await stat(canonicalDir)
  } catch {
    throw new Error('Workspace directory does not exist.')
  }
  if (!info.isDirectory()) {
    throw new Error('Workspace path must point to an existing directory.')
  }
  return canonicalDir
}

export async function assertAncestorsContained(
  canonicalRoot: string,
  targetPath: string
): Promise<void> {
  const parts = relative(canonicalRoot, targetPath).split(sep).filter(Boolean)
  let cursor = canonicalRoot
  for (const part of parts.slice(0, -1)) {
    cursor = join(cursor, part)
    const entry = await lstat(cursor).catch(() => null)
    if (!entry) {
      break
    }
    if (entry.isSymbolicLink()) {
      if (!isWithinOrEqual(await realpath(cursor), canonicalRoot)) {
        throw new Error('Access denied: symlink escapes authorized workspace.')
      }
    } else if (!entry.isDirectory()) {
      throw new Error('Target ancestor path is not a directory.')
    }
  }
}

export async function resolveContainedFile(
  canonicalRoot: string,
  rawFilePath: string,
  mustExist: boolean
): Promise<string> {
  const trimmed = rawFilePath.trim()
  if (trimmed.length === 0 || trimmed.includes('\0')) {
    throw new Error('File path must be a non-empty string without null bytes.')
  }
  const candidate = isAbsolute(trimmed) ? resolve(trimmed) : resolve(canonicalRoot, trimmed)
  if (!isStrictlyWithin(candidate, canonicalRoot)) {
    throw new Error('Access denied: file path escapes authorized workspace.')
  }
  await assertAncestorsContained(canonicalRoot, candidate)
  const existing = await lstat(candidate).catch(() => null)
  if (existing) {
    if (existing.isSymbolicLink() || !existing.isFile()) {
      throw new Error('Refusing to read or modify symlink or non-regular file.')
    }
    const realTarget = await realpath(candidate)
    if (!isStrictlyWithin(realTarget, canonicalRoot)) {
      throw new Error('Access denied: resolved file escapes authorized workspace.')
    }
    return realTarget
  }
  if (mustExist) {
    throw new Error('Target file does not exist in workspace.')
  }
  return candidate
}

export async function atomicWriteContainedFile(
  canonicalRoot: string,
  targetPath: string,
  content: string
): Promise<void> {
  const parent = dirname(targetPath)
  await assertAncestorsContained(canonicalRoot, targetPath)
  await mkdir(parent, { recursive: true })
  if (!isWithinOrEqual(await realpath(parent), canonicalRoot)) {
    throw new Error('Access denied: target parent resolves outside authorized workspace.')
  }
  const existing = await lstat(targetPath).catch(() => null)
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error('Refusing to overwrite symlink or non-regular file.')
  }
  const tmpPath = `${targetPath}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`
  try {
    await writeFile(tmpPath, content, { encoding: 'utf8', flag: 'wx' })
    await rename(tmpPath, targetPath)
  } finally {
    await rm(tmpPath, { force: true }).catch(() => {})
  }
}

function locatePatchOffset(content: string, search: string, line?: number): number {
  if (line !== undefined) {
    const lines = content.split('\n')
    let offset = 0
    const startIdx = Math.max(0, Math.min(lines.length - 1, line - 1))
    for (let i = 0; i < Math.max(0, startIdx - 2); i += 1) {
      offset += lines[i]!.length + 1
    }
    const near = content.indexOf(search, offset)
    if (near !== -1) {
      return near
    }
  }
  return content.indexOf(search)
}

function buildDiffPreview(filePath: string, search: string, replace: string): string {
  const removed = search
    .split('\n')
    .map((l) => `- ${l}`)
    .join('\n')
  const added = replace
    .split('\n')
    .map((l) => `+ ${l}`)
    .join('\n')
  return `--- ${basename(filePath)}\n+++ ${basename(filePath)}\n${removed}\n${added}`
}

export function registerCerudenStudioFsHandlers(
  ipc: IpcHandleRegistrar,
  authorizeWorkspacePath: WorkspacePathAuthorizer
): void {
  const snapshotsByWorkspace = new Map<string, StoredSnapshot[]>()

  ipc.handle('perient:studio:applySourcePatch', async (_event, rawArgs?: unknown) => {
    if (
      !isRecord(rawArgs) ||
      typeof rawArgs.workspacePath !== 'string' ||
      typeof rawArgs.filePath !== 'string' ||
      typeof rawArgs.search !== 'string' ||
      typeof rawArgs.replace !== 'string'
    ) {
      throw new Error(
        'applySourcePatch requires workspacePath, filePath, search, and replace strings.'
      )
    }
    if (rawArgs.search.length === 0) {
      throw new Error('applySourcePatch search string must not be empty.')
    }
    if (
      rawArgs.line !== undefined &&
      (typeof rawArgs.line !== 'number' || !Number.isInteger(rawArgs.line) || rawArgs.line < 1)
    ) {
      throw new TypeError('applySourcePatch line must be a positive integer.')
    }
    const workspace = await resolveValidatedWorkspaceDir(
      rawArgs.workspacePath,
      authorizeWorkspacePath
    )
    const targetFile = await resolveContainedFile(workspace, rawArgs.filePath, true)
    if ((await stat(targetFile)).size > MAX_SOURCE_BYTES) {
      throw new Error('Target source file exceeds 2 MiB studio patch limit.')
    }
    const original = await readFile(targetFile, 'utf8')
    const idx = locatePatchOffset(original, rawArgs.search, rawArgs.line)
    if (idx === -1) {
      return { applied: false, snapshotId: '', filePath: targetFile, diffPreview: '' }
    }
    const customId = rawArgs.snapshotId
    if (
      customId !== undefined &&
      (typeof customId !== 'string' || !SNAPSHOT_ID_RE.test(customId))
    ) {
      throw new Error('Invalid snapshotId format.')
    }
    const snapshotId = customId ?? `snap_${randomUUID().slice(0, 12)}`
    const patched = `${original.slice(0, idx)}${rawArgs.replace}${original.slice(idx + rawArgs.search.length)}`
    await atomicWriteContainedFile(workspace, targetFile, patched)
    const list = snapshotsByWorkspace.get(workspace) ?? []
    list.unshift({
      id: snapshotId,
      filePath: targetFile,
      previousContent: original,
      createdAt: Date.now(),
      summary: `Patched ${relative(workspace, targetFile)}`
    })
    if (list.length > MAX_SNAPSHOTS_PER_WORKSPACE) {
      list.length = MAX_SNAPSHOTS_PER_WORKSPACE
    }
    snapshotsByWorkspace.set(workspace, list)
    return {
      applied: true,
      snapshotId,
      filePath: targetFile,
      diffPreview: buildDiffPreview(targetFile, rawArgs.search, rawArgs.replace)
    }
  })

  ipc.handle('perient:studio:undoSourcePatch', async (_event, rawArgs?: unknown) => {
    if (
      !isRecord(rawArgs) ||
      typeof rawArgs.workspacePath !== 'string' ||
      typeof rawArgs.snapshotId !== 'string'
    ) {
      throw new Error('undoSourcePatch requires workspacePath and snapshotId strings.')
    }
    const workspace = await resolveValidatedWorkspaceDir(
      rawArgs.workspacePath,
      authorizeWorkspacePath
    )
    const list = snapshotsByWorkspace.get(workspace)
    const index = list ? list.findIndex((s) => s.id === rawArgs.snapshotId) : -1
    if (!list || index === -1) {
      return { restored: false, filePath: '' }
    }
    const snapshot = list[index]!
    const targetFile = await resolveContainedFile(workspace, snapshot.filePath, false)
    await atomicWriteContainedFile(workspace, targetFile, snapshot.previousContent)
    list.splice(index, 1)
    return { restored: true, filePath: targetFile }
  })

  ipc.handle('perient:studio:listSnapshots', async (_event, rawArgs?: unknown) => {
    if (!isRecord(rawArgs) || typeof rawArgs.workspacePath !== 'string') {
      throw new Error('listSnapshots requires a workspacePath string.')
    }
    const workspace = await resolveValidatedWorkspaceDir(
      rawArgs.workspacePath,
      authorizeWorkspacePath
    )
    return (snapshotsByWorkspace.get(workspace) ?? []).map(
      ({ id, filePath, createdAt, summary }): CerudenStudioSnapshotSummary => ({
        id,
        filePath,
        createdAt,
        summary
      })
    )
  })

  ipc.handle('perient:studio:saveDesignRules', async (_event, rawArgs?: unknown) => {
    if (
      !isRecord(rawArgs) ||
      typeof rawArgs.workspacePath !== 'string' ||
      typeof rawArgs.rulesMarkdown !== 'string'
    ) {
      throw new Error('saveDesignRules requires workspacePath and rulesMarkdown strings.')
    }
    const bytesWritten = Buffer.byteLength(rawArgs.rulesMarkdown, 'utf8')
    if (bytesWritten > MAX_RULES_BYTES) {
      throw new Error('Design rules markdown exceeds 512 KiB limit.')
    }
    const workspace = await resolveValidatedWorkspaceDir(
      rawArgs.workspacePath,
      authorizeWorkspacePath
    )
    const rulesPath = await resolveContainedFile(
      workspace,
      join('.ceruden', 'design-rules.md'),
      false
    )
    await atomicWriteContainedFile(workspace, rulesPath, rawArgs.rulesMarkdown)
    return { path: rulesPath, bytesWritten }
  })

  registerCerudenCanvasFsHandlers(ipc, authorizeWorkspacePath)
}
