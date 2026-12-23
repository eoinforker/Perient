import type { CommentThread, ManualEditPatch } from '../../../../shared/studio'

/** Tells the agent which files the edited and commented elements were written in. */
export async function describeStudioElementSources(
  browserPageId: string,
  patches: readonly ManualEditPatch[],
  threads: readonly CommentThread[]
): Promise<string> {
  const selectors = [
    ...patches.map((patch) => patch.target.selector),
    ...threads.filter((thread) => !thread.resolved).map((thread) => thread.anchor.selector)
  ].filter(Boolean)
  if (selectors.length === 0) {
    return ''
  }
  const sources = await window.api.browser
    .readElementSources({ browserPageId, selectors })
    .catch(() => ({}))
  const lines = Object.entries(sources).map(
    ([selector, source]) => `- ${JSON.stringify(selector)}: ${source}`
  )
  return lines.length > 0 ? ['## Where these are written', ...lines].join('\n') : ''
}
