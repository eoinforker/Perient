import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allowedOnSeconds, maxCustomers, PLANS, secondsUsed } from '../src/plans.ts'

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
  assert.equal(allowedOnSeconds({ ...base, usedSeconds: 0, reservedSeconds: 0 }), 4 * HOUR)
  assert.equal(
    allowedOnSeconds({ ...base, usedSeconds: 90 * HOUR, reservedSeconds: 8 * HOUR }),
    2 * HOUR
  )
  assert.equal(
    allowedOnSeconds({ ...base, size: 'large', usedSeconds: 94 * HOUR, reservedSeconds: 0 }),
    3 * HOUR
  )
  assert.equal(allowedOnSeconds({ ...base, usedSeconds: 100 * HOUR, reservedSeconds: 0 }), null)
})

test('every plan makes money even when someone uses all of it', () => {
  const BOAT_DOLLARS_PER_HOUR = 0.036
  for (const { dollars, includedSeconds } of Object.values(PLANS)) {
    // The worst case we plan for: 20% tax taken out of the price, and a foreign card.
    const received = (dollars / 1.2) * (1 - 0.061) - 0.3
    const left = received - (includedSeconds / HOUR) * BOAT_DOLLARS_PER_HOUR
    assert.ok(left > 1.5, `$${dollars} leaves $${left}`)
  }
})

test('sign-ups pause before Boat would charge us for starts', () => {
  assert.equal(maxCustomers(200), 16)
  assert.equal(maxCustomers(0), 0)
})
