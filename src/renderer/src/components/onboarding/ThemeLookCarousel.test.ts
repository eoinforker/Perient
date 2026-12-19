import { afterEach, describe, expect, it, vi } from 'vitest'
import { openThemePluginDirectory, THEME_PLUGINS_URL } from './ThemeLookCarousel'

describe('ThemeLookCarousel plugin directory link', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('points theme plugin browsing at Perient docs instead of orca.dev', () => {
    expect(THEME_PLUGINS_URL).toBe(
      'https://github.com/eoinforker/ceruden/blob/main/docs/PERIENT.md#switchable-atmospheres--themes'
    )
    expect(THEME_PLUGINS_URL).not.toContain('orca.dev')

    const openUrl = vi.fn()
    vi.stubGlobal('window', { api: { shell: { openUrl } } })

    openThemePluginDirectory()

    expect(openUrl).toHaveBeenCalledWith(THEME_PLUGINS_URL)
  })
})
