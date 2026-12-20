import { describe, expect, it } from 'vitest'
import { isOrcaAttributedPrompt } from './macos-tcc-prompt-watch'

describe('isOrcaAttributedPrompt', () => {
  it('matches Perient macOS bundle identifiers and ignores upstream Ceruden identifiers', () => {
    const base = {
      service: 'kTCCServiceSystemPolicyDocumentsFolder',
      accessingIdentifier: 'com.apple.Terminal'
    }
    expect(isOrcaAttributedPrompt({ ...base, responsibleIdentifier: 'dev.perient.app' })).toBe(true)
    expect(
      isOrcaAttributedPrompt({ ...base, responsibleIdentifier: 'dev.perient.app.helper' })
    ).toBe(true)
    expect(isOrcaAttributedPrompt({ ...base, responsibleIdentifier: 'dev.perient.app.dev' })).toBe(
      true
    )
    expect(isOrcaAttributedPrompt({ ...base, responsibleIdentifier: 'com.stablyai.orca' })).toBe(
      false
    )
    expect(
      isOrcaAttributedPrompt({ ...base, responsibleIdentifier: 'com.stablyai.orca.dev' })
    ).toBe(false)
  })
})
