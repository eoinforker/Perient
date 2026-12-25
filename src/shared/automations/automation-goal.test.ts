import { describe, expect, it } from 'vitest'
import { goalAfterUpdate, goalEnded, goalProgress, type AutomationGoal } from './automation-goal'

const goal: AutomationGoal = { outcome: 'main is green', maxChecks: 3, startedAt: 100 }
const run = (createdAt: number, status: 'completed' | 'dispatch_failed' | 'skipped_missed') => ({
  createdAt,
  status
})

describe('a goal never runs past its checks', () => {
  it('counts failed runs, but not skipped ones or those before it started', () => {
    const runs = [
      run(50, 'completed'),
      run(110, 'completed'),
      run(120, 'skipped_missed'),
      run(130, 'dispatch_failed')
    ]
    expect(goalProgress(goal, runs)).toEqual({ used: 2, max: 3, state: 'open' })
    expect(goalEnded(goal, () => [...runs, run(140, 'completed')])).toBe(true)
    expect(goalEnded(undefined, () => runs)).toBe(false)
  })

  it('ends when met, keeps that through later edits, and starts over only when turned back on', () => {
    const met = goalAfterUpdate({ goal, enabled: true }, { goalPatch: { met: 'CI run 9' } }, 200)
    expect(met?.met).toEqual({ at: 200, proof: 'CI run 9' })
    expect(goalAfterUpdate({ goal: met, enabled: false }, {}, 300)).toEqual(met)
    expect(goalAfterUpdate({ goal: met, enabled: false }, { enabled: true }, 400)).toEqual({
      ...goal,
      startedAt: 400
    })
  })

  it('keeps the count when only the limit is raised', () => {
    expect(goalAfterUpdate({ goal, enabled: true }, { goalPatch: { maxChecks: 23 } }, 500)).toEqual(
      { ...goal, maxChecks: 23 }
    )
  })
})
