import { useState } from 'react'
import { defineFixture } from '../../component-fixtures/component-fixture'
import {
  usePluginTerminalThemeStore,
  usePluginThemeStore
} from '@/store/plugins/appearance/plugin-themes'
import { getDefaultSettings } from '../../../../shared/ceruden-profiles/constants'
import type { GlobalSettings } from '../../../../shared/settings/global-settings-types'
import type { PluginThemeRegistration } from '../../../../shared/plugins/artifacts/plugin-theme-artifact'
import type { PluginTerminalThemeRegistration } from '../../../../shared/plugins/artifacts/plugin-terminal-theme-artifact'
import { ThemeStep } from './ThemeStep'

type ThemeContribution = { id: string; title: string; path: string }
type ThemeManifest = {
  id: string
  publisher: string
  name: string
  contributes: {
    themes: ThemeContribution[]
    terminalThemes: ThemeContribution[]
  }
}
type AppThemeFile = { base: 'dark' | 'light'; tokens: Record<string, string> }
type TerminalThemeFile = {
  mode: 'dark' | 'light'
  terminal: PluginTerminalThemeRegistration['terminal']
}

const PLUGIN_ROOT = '../../../../../resources/plugins/launch/perient.perient-themes'

// Load the real bundled artifacts so the gallery reflects the exact shipped Perient themes.
const manifestModules = import.meta.glob<ThemeManifest>(
  '../../../../../resources/plugins/launch/perient.perient-themes/ceruden-plugin.json',
  { eager: true, import: 'default' }
)
const appThemeFiles = import.meta.glob<AppThemeFile>(
  '../../../../../resources/plugins/launch/perient.perient-themes/themes/*.json',
  { eager: true, import: 'default' }
)
const terminalThemeFiles = import.meta.glob<TerminalThemeFile>(
  '../../../../../resources/plugins/launch/perient.perient-themes/terminal/*.json',
  { eager: true, import: 'default' }
)

const manifest = Object.values(manifestModules)[0]
const pluginKey = manifest ? `${manifest.publisher}.${manifest.id}` : 'perient.perient-themes'
const pluginName = manifest?.name ?? 'Perient Themes'

const appThemes: PluginThemeRegistration[] = (manifest?.contributes.themes ?? []).flatMap(
  (entry) => {
    const file = appThemeFiles[`${PLUGIN_ROOT}/${entry.path}`]
    if (!file) {
      return []
    }
    return [
      {
        id: `plugin:${pluginKey}/${entry.id}`,
        base: file.base,
        tokens: file.tokens,
        revision: '1',
        pluginKey,
        pluginName,
        label: entry.title
      }
    ]
  }
)

const terminalThemes: PluginTerminalThemeRegistration[] = (
  manifest?.contributes.terminalThemes ?? []
).flatMap((entry) => {
  const file = terminalThemeFiles[`${PLUGIN_ROOT}/${entry.path}`]
  if (!file) {
    return []
  }
  return [
    {
      id: `plugin:${pluginKey}/${entry.id}`,
      pluginKey,
      pluginName,
      label: entry.title,
      mode: file.mode,
      terminal: file.terminal
    }
  ]
})

function seedPerientThemes(): void {
  usePluginThemeStore.setState({ entries: appThemes, loaded: true })
  usePluginTerminalThemeStore.setState({ entries: terminalThemes, loaded: true })
  window.api.settings.previewGhosttyImport = async () => ({
    found: false,
    diff: {},
    unsupportedKeys: []
  })
}

function ThemeStepHarness({ initialTheme }: { initialTheme: 'light' | 'dark' }) {
  const [settings, setSettings] = useState<GlobalSettings>(() => ({
    ...getDefaultSettings('/Users/preview'),
    theme: initialTheme
  }))
  const [theme, setTheme] = useState<GlobalSettings['theme']>(initialTheme)
  const [baseline, setBaseline] = useState<GlobalSettings | null>(settings)

  return (
    <ThemeStep
      theme={theme}
      onThemeChange={setTheme}
      settings={settings}
      updateSettings={async (updates) => setSettings((current) => ({ ...current, ...updates }))}
      lookBaseline={baseline}
      onLookBaselineChange={setBaseline}
    />
  )
}

export const gallery = defineFixture({
  width: 1180,
  setup: seedPerientThemes,
  render: () => (
    <div className="space-y-8 p-6">
      <ThemeStepHarness initialTheme="light" />
      <ThemeStepHarness initialTheme="dark" />
    </div>
  )
})
