import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  browserViewportPresetToOverride,
  getBrowserViewportPreset
} from '../../../../../shared/browser/guest-lifecycle/browser-viewport-presets'
import {
  COMPARED_PAGE_SIZES,
  type ComparedPageSize
} from '../../../../../shared/browser/page-sizes/compared-page-sizes'
import type { BrowserViewportPresetId } from '../../../../../shared/browser/workspaces/browser-workspace-types'
import { reportBrowserPageViewportScrollState } from '../host-guest/viewport/browser-page-viewport-load-reapply'

export type PageSizePictures = Partial<Record<ComparedPageSize, string | null>>

const CODE_CHANGED = /^\[vite\] (?:css )?hot updated|^\[Fast Refresh\] done|^\[HMR\] Updated/
const SETTLE_AFTER_CHANGE_MS = 500

/** Pictures each size in turn while open, and again after the page's code changes. */
export function usePageSizePictures(
  browserPageId: string,
  viewportPresetId: BrowserViewportPresetId | null,
  webviewRef: RefObject<Electron.WebviewTag | null>
): { pictures: PageSizePictures; busy: boolean; refresh: () => void } {
  const [pictures, setPictures] = useState<PageSizePictures>({})
  const [busy, setBusy] = useState(true)
  const [round, setRound] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const refresh = useCallback(() => {
    setBusy(true)
    setRound((now) => now + 1)
  }, [])

  useEffect(() => {
    let live = true
    const preset = getBrowserViewportPreset(viewportPresetId)
    const restore = preset ? browserViewportPresetToOverride(preset) : null
    void (async () => {
      for (const size of COMPARED_PAGE_SIZES) {
        if (!live) {
          return
        }
        const picture = await window.api.browser
          .capturePageAtSize({ browserPageId, size, restore })
          .catch(() => null)
        if (live) {
          setPictures((now) => ({ ...now, [size]: picture ?? now[size] ?? null }))
        }
      }
      reportBrowserPageViewportScrollState(browserPageId)
      if (live) {
        setBusy(false)
      }
    })()
    return () => {
      live = false
    }
  }, [browserPageId, round, viewportPresetId])

  useEffect(() => {
    const webview = webviewRef.current
    if (!webview) {
      return
    }
    const later = (): void => {
      clearTimeout(timer.current)
      timer.current = setTimeout(refresh, SETTLE_AFTER_CHANGE_MS)
    }
    const onConsole = (event: Electron.ConsoleMessageEvent): void => {
      if (CODE_CHANGED.test(event.message)) {
        later()
      }
    }
    webview.addEventListener('console-message', onConsole)
    webview.addEventListener('did-stop-loading', later)
    return () => {
      clearTimeout(timer.current)
      webview.removeEventListener('console-message', onConsole)
      webview.removeEventListener('did-stop-loading', later)
    }
  }, [refresh, webviewRef])

  return { pictures, busy, refresh }
}
