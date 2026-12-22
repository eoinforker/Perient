export type TimedPhrase = { at: number; text: string }

type LiveWords = { tentative: string; speechPending: boolean }

/** A phrase heard so far. `words` stays null until its own text has shown up. */
type HeardPhrase = { at: number; words: number | null }

const BOUNDARY_SLACK_WORDS = 3

const splitWords = (text: string): string[] => text.split(/\s+/).filter(Boolean)

/** Finished text is decoded again as a whole, so counts can drift by a word or two; prefer a sentence end nearby. */
function boundaryNear(words: readonly string[], expected: number): number {
  for (let slack = 0; slack <= BOUNDARY_SLACK_WORDS; slack++) {
    for (const at of [expected - slack, expected + slack]) {
      if (at > 0 && at < words.length && /[.!?。！？]["'”’)]*$/.test(words[at - 1])) {
        return at
      }
    }
  }
  return Math.min(expected, words.length)
}

/** Gives each phrase in finished text the time it was started. */
export function createRecordingPhraseTracker(startedAt: number): {
  note: (live: LiveWords, now: number) => void
  /** `speechOver`: nothing is still being said, so the text covers every phrase heard. */
  take: (text: string, speechOver: boolean, now: number) => TimedPhrase[]
} {
  let previousEnd = startedAt
  let phrases: HeardPhrase[] = []
  let last: LiveWords = { tentative: '', speechPending: false }

  return {
    note(live, now) {
      const open = phrases.at(-1)
      const startsWithText = !last.tentative && !!live.tentative && !phrases.length
      if ((live.speechPending && !last.speechPending) || startsWithText) {
        phrases.push({ at: now, words: null })
      } else if (last.speechPending && !live.speechPending && open?.words === null) {
        const counted = phrases.reduce((total, phrase) => total + (phrase.words ?? 0), 0)
        const words = splitWords(live.tentative).length - counted
        if (words > 0) {
          open.words = words
        } else {
          // A cough: speech was heard but no words came of it.
          phrases.pop()
        }
      }
      last = live
    },
    take(text, speechOver, now) {
      const finished = phrases.filter((phrase) => phrase.words !== null)
      const covered = speechOver || finished.length === 0 ? phrases : finished
      phrases = phrases.filter((phrase) => !covered.includes(phrase))
      const fallbackStart = previousEnd
      previousEnd = now
      // A cloud model reports nothing until the end; its one phrase covers everything since the last.
      if (covered.length < 2) {
        return [{ at: covered[0]?.at ?? fallbackStart, text }]
      }
      const words = splitWords(text)
      const result: TimedPhrase[] = []
      let from = 0
      covered.forEach((phrase, index) => {
        const end =
          index === covered.length - 1 || phrase.words === null
            ? words.length
            : Math.max(from, boundaryNear(words, from + phrase.words))
        if (end > from) {
          result.push({ at: phrase.at, text: words.slice(from, end).join(' ') })
        }
        from = end
      })
      return result
    }
  }
}
