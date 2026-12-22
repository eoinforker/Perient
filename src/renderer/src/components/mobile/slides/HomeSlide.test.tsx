// @vitest-environment happy-dom

import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HomeSlide } from './HomeSlide'

vi.mock('@/i18n/use-translate', () => ({
  useTranslate: () => (_key: string, defaultValue: string) => defaultValue
}))

describe('HomeSlide', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders CerufoxMark mascot and the Ceruden brand title in the phone header', () => {
    const { container } = render(<HomeSlide tapping={false} />)
    const logo = container.querySelector('svg.mp-ceruden-logo')
    expect(logo).not.toBeNull()
    expect(logo?.querySelectorAll('path').length).toBeGreaterThanOrEqual(2)
    expect(container.querySelector('.mp-app-brand-name')?.textContent).toBe('Ceruden')
  })
})
