import { useEffect, useState, type RefObject } from 'react'
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'
import { translate } from '@/i18n/i18n'
import { isLoopbackBrowserUrl } from '../../../../../shared/browser/navigation/loopback-browser-url'
import {
  PAGE_ERROR_SCRIPT,
  readPageError,
  type PageError
} from '../../../../../shared/browser/page-error/page-error'

const CHECK_EVERY_MS = 2_000

function sourcePath(sourceId: string): string | null {
  try {
    const { pathname } = new URL(sourceId)
    return pathname.includes('/node_modules/') ? null : pathname.replace(/^\//, '') || null
  } catch {
    return null
  }
}

/** Watches the page you are building. Error screens appear without a navigation, so it looks again. */
export function usePageError(
  webviewRef: RefObject<Electron.WebviewTag | null>,
  url: string,
  enabled: boolean
): PageError | null {
  const [error, setError] = useState<PageError | null>(null)
  const watching = enabled && isLoopbackBrowserUrl(url)
  useEffect(() => {
    const webview = webviewRef.current
    if (!watching || !webview) {
      return
    }
    let live = true
    let reading = false
    let crash: PageError | null = null
    const onConsole = (event: Electron.ConsoleMessageEvent): void => {
      const uncaught = /^Uncaught (?:\(in promise\) )?(.+)/.exec(event.message)
      if (uncaught) {
        crash = {
          title: translate('browser.pageError.crashed', 'The page is blank'),
          message: uncaught[1]!.slice(0, 600),
          location: sourcePath(event.sourceId),
          code: null
        }
      }
    }
    const onStart = (event: Electron.DidStartNavigationEvent): void => {
      if (event.isMainFrame && !event.isInPlace) {
        crash = null
        setError(null)
      }
    }
    const check = async (): Promise<void> => {
      if (reading) {
        return
      }
      reading = true
      try {
        const next = readPageError(await webview.executeJavaScript(PAGE_ERROR_SCRIPT, false), crash)
        if (live) {
          setError((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next))
        }
      } catch {
        // The page is between documents; the next look settles it.
      } finally {
        reading = false
      }
    }
    webview.addEventListener('console-message', onConsole)
    webview.addEventListener('did-start-navigation', onStart)
    const stop = installWindowVisibilityInterval({
      run: () => void check(),
      intervalMs: CHECK_EVERY_MS
    })
    return () => {
      live = false
      stop()
      webview.removeEventListener('console-message', onConsole)
      webview.removeEventListener('did-start-navigation', onStart)
      setError(null)
    }
  }, [watching, webviewRef])
  return error
}
