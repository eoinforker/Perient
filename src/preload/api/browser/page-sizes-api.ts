import type { ComparedPageSize } from '../../../shared/browser/page-sizes/compared-page-sizes'
import type { BrowserViewportOverride } from '../../../shared/browser/workspaces/browser-workspace-types'

export type PageSizesApi = {
  /** A picture of the whole page at another size; `restore` is the size it goes back to. */
  capturePageAtSize: (args: {
    browserPageId: string
    size: ComparedPageSize
    restore: BrowserViewportOverride | null
  }) => Promise<string | null>
  /** The file and line behind each selector the page can trace. */
  readElementSources: (args: {
    browserPageId: string
    selectors: string[]
  }) => Promise<Record<string, string>>
}
