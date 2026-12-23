import { parseComponentStack, type ComponentStackFrame } from './component-stack-frames'
import {
  originalSourcePosition,
  isLibraryPath,
  sourceMapReference
} from './original-source-position'
import { resolveServerFrame, isServerFrame } from './next-server-frame'

export type SourceFetch = (url: string, init?: RequestInit) => Promise<Response>

const DEADLINE_MS = 1_500
const MAX_BYTES = 12_000_000
const MAX_FRAMES = 6

/** Page-chosen URLs are read only from the page's own origin, so a page cannot aim us elsewhere. */
function sameOriginUrl(url: string, pageUrl: string): string | null {
  try {
    const target = new URL(url)
    return /^https?:$/.test(target.protocol) && target.origin === new URL(pageUrl).origin
      ? target.href
      : null
  } catch {
    return null
  }
}

async function readText(fetchSource: SourceFetch, url: string, signal: AbortSignal) {
  const response = await fetchSource(url, { signal, redirect: 'error' })
  if (!response.ok || !response.body) {
    return null
  }
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.byteLength
    if (size > MAX_BYTES) {
      return null
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function resolveFrame(
  frame: ComponentStackFrame,
  pageUrl: string,
  read: (url: string) => Promise<string | null>
): Promise<string | null> {
  const moduleUrl = sameOriginUrl(frame.url, pageUrl)
  if (!moduleUrl || isLibraryPath(new URL(moduleUrl).pathname)) {
    return null
  }
  const reference = sourceMapReference((await read(moduleUrl)) ?? '')
  if (!reference) {
    return null
  }
  const inline = /^data:application\/json[^,]*?(;base64)?,(.*)$/.exec(reference)
  if (inline) {
    const json = inline[1]
      ? Buffer.from(inline[2]!, 'base64').toString('utf8')
      : decodeURIComponent(inline[2]!)
    return originalSourcePosition(json, moduleUrl, frame)
  }
  const mapUrl = sameOriginUrl(new URL(reference, moduleUrl).href, pageUrl)
  const json = mapUrl ? await read(mapUrl) : null
  return json ? originalSourcePosition(json, mapUrl!, frame) : null
}

/** File, line and column where the picked element was written, or null rather than a guess. */
export async function resolveElementSource(
  stacks: readonly string[],
  pageUrl: string,
  fetchSource: SourceFetch,
  deadlineMs = DEADLINE_MS
): Promise<string | null> {
  const frames = stacks.flatMap(parseComponentStack).slice(0, MAX_FRAMES)
  if (frames.length === 0) {
    return null
  }
  const signal = AbortSignal.timeout(deadlineMs)
  const reads = new Map<string, Promise<string | null>>()
  const read = (url: string): Promise<string | null> => {
    const pending = reads.get(url) ?? readText(fetchSource, url, signal)
    reads.set(url, pending)
    return pending
  }
  for (const frame of frames) {
    try {
      const found = isServerFrame(frame)
        ? await resolveServerFrame(frame, pageUrl, fetchSource, signal)
        : await resolveFrame(frame, pageUrl, read)
      if (found) {
        return found
      }
    } catch {
      if (signal.aborted) {
        return null
      }
    }
  }
  return null
}
