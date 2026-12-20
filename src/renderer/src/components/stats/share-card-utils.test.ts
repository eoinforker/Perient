import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formatDateRange,
  getDailySegments,
  getDailyTotal,
  CerudenLogo,
  PerientLogo
} from './share-card-utils'

describe('formatDateRange', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts the range on the first day the usage totals count', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 1, 15))

    expect(formatDateRange('7d', 'en-US')).toBe('Nov 25 – Dec 1, 2026')
  })
})

describe('getDailySegments', () => {
  it('stacks each day to the total printed above its bar', () => {
    const codexDay = {
      day: '2026-12-01',
      inputTokens: 1_000,
      cachedInputTokens: 900,
      outputTokens: 200,
      reasoningOutputTokens: 150,
      totalTokens: 1_200
    }
    const claudeDay = {
      day: '2026-12-01',
      inputTokens: 100,
      outputTokens: 200,
      cacheReadTokens: 900,
      cacheWriteTokens: 50
    }

    for (const day of [codexDay, claudeDay]) {
      const stacked = getDailySegments(day).reduce((sum, segment) => sum + segment.value, 0)
      expect(stacked).toBe(getDailyTotal(day))
    }
    expect(getDailyTotal(codexDay)).toBe(1_200)
  })
})

describe('PerientLogo', () => {
  it('renders PerientMark with a dark cutout and preserves the CerudenLogo alias', () => {
    expect(CerudenLogo).toBe(PerientLogo)
    const markup = renderToStaticMarkup(PerientLogo())
    expect(markup).toContain('viewBox="0 0 24 24"')
    expect(markup).toContain('--perient-mark-cutout:#111111')
    expect(markup).toContain('M4.6 2.8L9.4 6.5H14.6L19.4 2.8')
  })
})
