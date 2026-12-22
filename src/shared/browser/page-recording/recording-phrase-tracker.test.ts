import { expect, it } from 'vitest'
import { createRecordingPhraseTracker } from './recording-phrase-tracker'

it('puts every phrase of a merged transcript at the time it was started', () => {
  const tracker = createRecordingPhraseTracker(0)
  const say = (now: number, speechPending: boolean, tentative: string): void =>
    tracker.note({ speechPending, tentative }, now)

  say(1, true, '')
  say(3, false, 'This button is broken.')
  say(5, true, 'This button is broken.')
  say(6, false, 'This button is broken. Um the total is wrong')
  say(9, true, 'This button is broken. Um the total is wrong')
  // Finished text for the first two lands while the third is still being said.
  say(20, true, '')
  expect(tracker.take('This button is broken. The total is wrong.', false, 20)).toEqual([
    { at: 1, text: 'This button is broken.' },
    { at: 5, text: 'The total is wrong.' }
  ])

  // The last phrase never gets live text, because stopping decodes it with the rest.
  say(22, false, 'Make it blue.')
  say(24, true, 'Make it blue.')
  expect(tracker.take('Make it blue. Then ship it.', true, 26)).toEqual([
    { at: 9, text: 'Make it blue.' },
    { at: 24, text: 'Then ship it.' }
  ])
})
