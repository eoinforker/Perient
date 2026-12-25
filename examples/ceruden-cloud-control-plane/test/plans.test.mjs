import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allowedOnSeconds, secondsUsed } from '../src/plans.ts'

const HOUR = 3600
const base = { size: 'default', requestedSeconds: null, includedSeconds: 100 * HOUR }

test('charges exact seconds, never past the stop time', () => {
  const on = { size: 'default', meteredAt: 0, stopsAt: HOUR * 1000 }
  assert.equal(secondsUsed({ ...on, now: 90_000 }), 90)
  assert.equal(secondsUsed({ ...on, now: 5 * HOUR * 1000 }), HOUR)
  assert.equal(secondsUsed({ ...on, now: -5 }), 0)
  assert.equal(secondsUsed({ ...on, size: 'small', now: 90_000 }), 45)
  // Checking every five minutes adds up to the same hour as checking once.
  let total = 0
  for (let at = 0; at < HOUR; at += 300) {
    total += secondsUsed({ ...on, meteredAt: at * 1000, now: (at + 300) * 1000 })
  }
  assert.equal(total, HOUR)
})

test('only allows time the account still has', () => {
  assert.equal(allowedOnSeconds({ ...base, usedSeconds: 0, reservedSeconds: 0 }), 24 * HOUR)
  assert.equal(
    allowedOnSeconds({ ...base, usedSeconds: 90 * HOUR, reservedSeconds: 8 * HOUR }),
    2 * HOUR
  )
  assert.equal(
    allowedOnSeconds({ ...base, size: 'large', usedSeconds: 90 * HOUR, reservedSeconds: 0 }),
    5 * HOUR
  )
  assert.equal(allowedOnSeconds({ ...base, usedSeconds: 100 * HOUR, reservedSeconds: 0 }), null)
})
