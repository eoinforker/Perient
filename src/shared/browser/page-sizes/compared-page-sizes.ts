import type { BrowserViewportPresetId } from '../workspaces/browser-workspace-types'

export const COMPARED_PAGE_SIZES = [
  'mobile-m',
  'tablet',
  'laptop-l'
] as const satisfies readonly BrowserViewportPresetId[]

export type ComparedPageSize = (typeof COMPARED_PAGE_SIZES)[number]

export function isComparedPageSize(value: unknown): value is ComparedPageSize {
  return COMPARED_PAGE_SIZES.some((size) => size === value)
}
