import type { WebContents } from 'electron'
import { requestGrabExecution } from '../grab-guest-execution'
import { grabGuestSelectorScript } from '../grab-guest-point-script'
import { clampGrabPayloadWithSource } from './describe-element-source'

const MAX_SELECTORS = 12

/** Names the file and line behind each selector; elements the page can't trace are left out. */
export async function readElementSources(
  guest: WebContents,
  selectors: unknown
): Promise<Record<string, string>> {
  const wanted = Array.isArray(selectors)
    ? selectors.filter(
        (item): item is string => typeof item === 'string' && item !== '' && item.length < 2_000
      )
    : []
  const sources: Record<string, string> = Object.create(null)
  for (const selector of [...new Set(wanted)].slice(0, MAX_SELECTORS)) {
    const result = await requestGrabExecution(guest, grabGuestSelectorScript(selector), {
      loadedOnly: true
    })
    const payload = result.ok ? await clampGrabPayloadWithSource(guest, result.value) : null
    if (payload?.target.sourceFile) {
      sources[selector] = payload.target.sourceFile
    }
  }
  return { ...sources }
}
