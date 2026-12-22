// Adapted from can1357/oh-my-pi (MIT, see resources/licenses/oh-my-pi/LICENSE)
// and Perient/Voveo design, hygiene, and open-weight runner modules.

import * as crypto from 'node:crypto'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import type { VoveoClampedElement } from './privacy-scrub'

export type VoveoDesignAnnotation = {
  readonly id: string
  readonly label: string
  readonly pageUrl: string
  readonly selector: string
  readonly source?: { readonly file: string; readonly line: number }
  readonly note: string
  readonly styles?: Record<string, string>
  readonly deliveryState: 'pending' | 'delivering'
  readonly updatedAt: number
}

export type VoveoDesignMarkupShape = {
  readonly id: string
  readonly tool: 'arrow' | 'rect' | 'freehand' | 'callout'
  readonly label?: string
}

export type VoveoGuide = {
  readonly axis: 'x' | 'y'
  readonly at: number
}

export type VoveoWorkspaceDesignState = {
  stageUrl: string
  detailMode: 'summary' | 'full'
  selection: VoveoClampedElement[]
  annotations: VoveoDesignAnnotation[]
  markup: { readonly shapes: VoveoDesignMarkupShape[]; readonly note?: string } | null
  guides: VoveoGuide[]
}

export const DEFAULT_VOVEO_STAGE_URL = 'http://127.0.0.1:29417'

export function createDefaultDesignState(): VoveoWorkspaceDesignState {
  return {
    stageUrl: process.env.VOVEO_STAGE_URL || DEFAULT_VOVEO_STAGE_URL,
    detailMode: 'summary',
    selection: [],
    annotations: [],
    markup: null,
    guides: []
  }
}

export function voveoStatePath(cwd: string): string {
  return path.join(cwd, '.voveo', 'design-state.json')
}

const fileWriteQueues = new Map<string, Promise<void>>()
let atomicWriteCounter = 0

export async function serializedFileOp<T>(filePath: string, op: () => Promise<T>): Promise<T> {
  const key = path.resolve(filePath)
  const prev = fileWriteQueues.get(key) ?? Promise.resolve()
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  const next = prev.then(() => gate)
  fileWriteQueues.set(key, next)
  await prev
  try {
    return await op()
  } finally {
    release()
    if (fileWriteQueues.get(key) === next) {
      fileWriteQueues.delete(key)
    }
  }
}

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true, mode: 0o700 })
  const existing = await fs.lstat(filePath).catch(() => null)
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error('Refusing to overwrite symlink or non-regular file')
  }
  const seq = ++atomicWriteCounter
  const rand = crypto.randomBytes(6).toString('hex')
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${seq}.${rand}.tmp`
  try {
    await fs.writeFile(tmpPath, `${JSON.stringify(data, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx'
    })
    if (process.platform !== 'win32') {
      await fs.chmod(tmpPath, 0o600)
    }
    await fs.rename(tmpPath, filePath)
  } catch (error) {
    await fs.rm(tmpPath, { force: true }).catch(() => {})
    throw error
  }
}

export async function loadVoveoDesignState(cwd: string): Promise<VoveoWorkspaceDesignState> {
  try {
    const raw = await fs.readFile(voveoStatePath(cwd), 'utf8')
    const parsed = JSON.parse(raw) as Partial<VoveoWorkspaceDesignState>
    return {
      stageUrl:
        typeof parsed.stageUrl === 'string' ? parsed.stageUrl : createDefaultDesignState().stageUrl,
      detailMode: parsed.detailMode === 'full' ? 'full' : 'summary',
      selection: Array.isArray(parsed.selection) ? parsed.selection : [],
      annotations: Array.isArray(parsed.annotations)
        ? parsed.annotations.map((item) => ({ ...item, deliveryState: 'pending' }))
        : [],
      markup: parsed.markup ?? null,
      guides: Array.isArray(parsed.guides) ? parsed.guides : []
    }
  } catch {
    return createDefaultDesignState()
  }
}

export async function saveVoveoDesignState(
  cwd: string,
  state: VoveoWorkspaceDesignState
): Promise<void> {
  const filePath = voveoStatePath(cwd)
  await serializedFileOp(filePath, () => atomicWriteJson(filePath, state))
}

export async function mutateVoveoDesignState(
  cwd: string,
  mutator: (
    state: VoveoWorkspaceDesignState
  ) => VoveoWorkspaceDesignState | void | Promise<VoveoWorkspaceDesignState | void>
): Promise<VoveoWorkspaceDesignState> {
  const filePath = voveoStatePath(cwd)
  return await serializedFileOp(filePath, async () => {
    const current = await loadVoveoDesignState(cwd)
    const updated = (await mutator(current)) ?? current
    await atomicWriteJson(filePath, updated)
    return updated
  })
}

export function formatVoveoAnnotationsMarkdown(
  state: VoveoWorkspaceDesignState,
  overrideMode?: 'summary' | 'full'
): string {
  const mode = overrideMode ?? state.detailMode
  if (state.annotations.length === 0 && !state.markup) {
    return '# Voveo Design Annotations\n\nNo queued annotations. Run `/stage` to pick, annotate, or draw on your live app.'
  }
  const lines: string[] = [`# Voveo Design Annotations (${state.annotations.length})`, '']
  for (let i = 0; i < state.annotations.length; i++) {
    const ann = state.annotations[i]!
    const where = ann.source ? `${ann.source.file}:${ann.source.line}` : ann.selector || ann.pageUrl
    lines.push(`${i + 1}. **${ann.label}** (\`${where}\`) — ${ann.note}`)
    if (mode === 'full' && ann.styles) {
      const pairs = Object.entries(ann.styles)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; ')
      if (pairs) {
        lines.push(`   - Styles: \`${pairs}\``)
      }
    }
  }
  if (state.markup) {
    lines.push('')
    lines.push(`## Draw-on-Screenshot Markup (${state.markup.shapes.length} shapes)`)
    if (state.markup.note) {
      lines.push(`- Note: ${state.markup.note}`)
    }
  }
  return lines.join('\n')
}
