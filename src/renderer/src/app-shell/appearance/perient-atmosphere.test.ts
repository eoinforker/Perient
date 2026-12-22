// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PluginTerminalThemeRegistration } from '../../../../shared/plugins/artifacts/plugin-terminal-theme-artifact'
import {
  applyPerientAtmosphere,
  applyPerientThemePreference,
  buildPerientAtmosphereUpdate,
  isPerientAtmosphereId,
  PERIENT_ATMOSPHERES,
  PERIENT_DAYLIGHT_THEME_ID,
  PERIENT_HAZEL_THEME_ID,
  PERIENT_NIGHT_THEME_ID,
  PERIENT_MOSS_THEME_ID,
  PERIENT_NORTH_THEME_ID,
  PERIENT_PAPER_THEME_ID,
  PERIENT_QUICK_ATMOSPHERES,
  PERIENT_THEMES_PLUGIN_KEY,
  PERIENT_WISTERIA_THEME_ID,
  resolvePerientAtmosphere
} from './perient-atmosphere'

function makeTerminalTheme(
  id: `plugin:${string}`,
  label: string,
  mode: 'light' | 'dark',
  background: string
): PluginTerminalThemeRegistration {
  return {
    id,
    label,
    mode,
    pluginKey: PERIENT_THEMES_PLUGIN_KEY,
    pluginName: 'Perient Themes',
    terminal: { background, foreground: mode === 'dark' ? '#f5efe2' : '#16140f' }
  }
}

const RENAMED_TERMINAL_THEMES: PluginTerminalThemeRegistration[] = [
  makeTerminalTheme(PERIENT_DAYLIGHT_THEME_ID, 'Perient Daylight', 'light', '#fdfcfa'),
  makeTerminalTheme(PERIENT_NIGHT_THEME_ID, 'Ceruden Night', 'dark', '#0b0f13'),
  makeTerminalTheme(PERIENT_NORTH_THEME_ID, 'Perient North', 'dark', '#081015'),
  makeTerminalTheme(PERIENT_WISTERIA_THEME_ID, 'Perient Wisteria', 'dark', '#151529'),
  makeTerminalTheme(PERIENT_PAPER_THEME_ID, 'Paper', 'light', '#ffffff'),
  makeTerminalTheme(PERIENT_MOSS_THEME_ID, 'Moss', 'dark', '#151c19')
]

afterEach(() => {
  window.localStorage.clear()
  document.documentElement.className = ''
  vi.restoreAllMocks()
})

describe('perient-atmosphere', () => {
  it('exposes all 7 bundled themes plus split with 3 quick-bar swatches', () => {
    expect(PERIENT_ATMOSPHERES.map((item) => item.id)).toEqual([
      'daylight',
      'night',
      'split',
      'hazel',
      'north',
      'wisteria',
      'paper',
      'moss'
    ])
    expect(PERIENT_QUICK_ATMOSPHERES.map((item) => item.id)).toEqual(['daylight', 'night', 'split'])
    expect(new Set(PERIENT_ATMOSPHERES.map((item) => item.pluginThemeId)).size).toBe(7)
    expect(isPerientAtmosphereId('wisteria')).toBe(true)
    expect(isPerientAtmosphereId('unknown')).toBe(false)
  })

  it('resolves all 7 bundled themes, split, and explicit daylight/night plugin IDs', () => {
    expect(resolvePerientAtmosphere({ dark: false, splitSheet: false })).toBe('daylight')
    expect(
      resolvePerientAtmosphere({
        dark: false,
        pluginAppThemeLight: PERIENT_DAYLIGHT_THEME_ID,
        splitSheet: false
      })
    ).toBe('daylight')
    expect(
      resolvePerientAtmosphere({
        dark: false,
        pluginAppThemeLight: PERIENT_PAPER_THEME_ID,
        splitSheet: false
      })
    ).toBe('paper')
    expect(resolvePerientAtmosphere({ dark: true, splitSheet: false })).toBe('night')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_NIGHT_THEME_ID,
        splitSheet: false
      })
    ).toBe('night')
    expect(resolvePerientAtmosphere({ dark: true, splitSheet: true })).toBe('split')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_NIGHT_THEME_ID,
        splitSheet: true
      })
    ).toBe('split')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_HAZEL_THEME_ID,
        splitSheet: false
      })
    ).toBe('hazel')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_NORTH_THEME_ID,
        splitSheet: false
      })
    ).toBe('north')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_WISTERIA_THEME_ID,
        splitSheet: false
      })
    ).toBe('wisteria')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_MOSS_THEME_ID,
        splitSheet: false
      })
    ).toBe('moss')
    expect(
      resolvePerientAtmosphere({
        dark: true,
        pluginAppThemeDark: PERIENT_NORTH_THEME_ID,
        splitSheet: true
      })
    ).toBeNull()
    expect(
      resolvePerientAtmosphere({
        dark: false,
        pluginAppThemeLight: 'plugin:other.pack/custom',
        splitSheet: false
      })
    ).toBeNull()
  })

  it('preserves system theme preference when picking an atmosphere of matching polarity', () => {
    const darkMatch = buildPerientAtmosphereUpdate('north', {
      currentTheme: 'system',
      systemPrefersDark: true
    })
    expect('theme' in darkMatch.updates).toBe(false)
    expect(darkMatch.documentTheme).toBe('system')
    expect(darkMatch.updates.pluginAppThemeDark).toBe(PERIENT_NORTH_THEME_ID)

    const lightMatch = buildPerientAtmosphereUpdate('paper', {
      currentTheme: 'system',
      systemPrefersDark: false
    })
    expect('theme' in lightMatch.updates).toBe(false)
    expect(lightMatch.documentTheme).toBe('system')
    expect(lightMatch.updates.pluginAppThemeLight).toBe(PERIENT_PAPER_THEME_ID)

    const crossPolarity = buildPerientAtmosphereUpdate('daylight', {
      currentTheme: 'system',
      systemPrefersDark: true
    })
    expect(crossPolarity.updates.theme).toBe('light')
    expect(crossPolarity.documentTheme).toBe('light')
    expect(crossPolarity.updates.pluginAppThemeLight).toBeNull()
  })

  it('syncs paired terminal ANSI themes by ID even after display label renames', () => {
    const baseTerminalSettings = {
      terminalThemeDark: 'Ghostty Default Style Dark',
      terminalThemeLight: 'Builtin Tango Light',
      terminalPluginPalettes: []
    }

    const paper = buildPerientAtmosphereUpdate('paper', {
      currentTheme: 'light',
      terminalSettings: baseTerminalSettings,
      terminalThemes: RENAMED_TERMINAL_THEMES,
      terminalThemesLoaded: true
    })
    expect(paper.updates.terminalThemeLight).toBe(PERIENT_PAPER_THEME_ID)
    expect(paper.updates.terminalUseSeparateLightTheme).toBe(true)
    expect(paper.updates.terminalPluginPalettes).toEqual([
      { id: PERIENT_PAPER_THEME_ID, colors: { background: '#ffffff', foreground: '#16140f' } }
    ])

    const moss = buildPerientAtmosphereUpdate('moss', {
      currentTheme: 'dark',
      terminalSettings: {
        terminalThemeDark: PERIENT_NIGHT_THEME_ID,
        terminalThemeLight: PERIENT_PAPER_THEME_ID,
        terminalPluginPalettes: [
          { id: PERIENT_PAPER_THEME_ID, colors: { background: '#ffffff', foreground: '#16140f' } }
        ]
      },
      terminalThemes: RENAMED_TERMINAL_THEMES,
      terminalThemesLoaded: true
    })
    expect(moss.updates.terminalThemeDark).toBe(PERIENT_MOSS_THEME_ID)
    expect(moss.updates.terminalPluginPalettes).toEqual([
      { id: PERIENT_MOSS_THEME_ID, colors: { background: '#151c19', foreground: '#f5efe2' } },
      { id: PERIENT_PAPER_THEME_ID, colors: { background: '#ffffff', foreground: '#16140f' } }
    ])

    // Skips terminal sync when plugin is disabled or loaded without the bundled theme.
    const disabled = buildPerientAtmosphereUpdate('wisteria', {
      terminalSettings: {
        ...baseTerminalSettings,
        disabledPlugins: [PERIENT_THEMES_PLUGIN_KEY]
      },
      terminalThemes: RENAMED_TERMINAL_THEMES,
      terminalThemesLoaded: true
    })
    expect('terminalThemeDark' in disabled.updates).toBe(false)

    const missing = buildPerientAtmosphereUpdate('wisteria', {
      terminalSettings: baseTerminalSettings,
      terminalThemes: [],
      terminalThemesLoaded: true
    })
    expect('terminalThemeDark' in missing.updates).toBe(false)
  })

  it('persists splitSheet and applies system preference without throwing on matchMedia absence', async () => {
    const updateSettings = vi.fn(async () => {})
    applyPerientAtmosphere('split', updateSettings, {
      currentTheme: 'system',
      systemPrefersDark: true
    })
    expect(window.localStorage.getItem('perient.splitSheet.v1')).toBe('true')
    expect(updateSettings).toHaveBeenCalledWith({
      pluginAppThemeDark: null,
      terminalThemeDark: PERIENT_NIGHT_THEME_ID
    })

    updateSettings.mockClear()
    applyPerientThemePreference('system', updateSettings)
    expect(updateSettings).toHaveBeenCalledWith({ theme: 'system' })
  })
})
