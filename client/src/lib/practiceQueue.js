// Pure queue building for practice sessions.
// A "review" is the stored card state for one question: { due: Date, lapses, state, questionUpdatedAt, ... }.

const MODES = ['smart', 'quick', 'weak']
export const PRACTICE_MODES = [
  { id: 'smart', label: 'Smart review', hint: 'Due cards first, then new ones' },
  { id: 'quick', label: 'Quick 10', hint: 'A short session of 10 cards' },
  { id: 'weak', label: 'Weak spots', hint: 'Cards you often forget' },
]

export const DEFAULT_NEW_PER_DAY = 10

function millis(value) {
  if (!value) return 0
  if (typeof value.toMillis === 'function') return value.toMillis()
  return new Date(value).getTime() || 0
}

/** A review is stale when the question was edited after it was last reviewed. */
export function isStale(review, question) {
  return millis(question.updatedAt) > millis(review.questionUpdatedAt)
}

/** Reviews that still apply to the question; stale or missing ones count as new. */
export function activeReview(review, question) {
  return review && !isStale(review, question) ? review : null
}

/** Round-robin across topics so a session mixes subjects. */
export function interleave(questions) {
  const groups = new Map()
  for (const q of questions) {
    if (!groups.has(q.topicId)) groups.set(q.topicId, [])
    groups.get(q.topicId).push(q)
  }
  const lists = [...groups.values()]
  const out = []
  for (let i = 0; lists.some((l) => i < l.length); i++) {
    for (const list of lists) if (i < list.length) out.push(list[i])
  }
  return out
}

/** Counts for the setup screen, honouring the daily new-card cap. */
export function countQueue({ questions, reviews, now = new Date(), newRemaining }) {
  let due = 0
  let fresh = 0
  for (const q of questions) {
    const review = activeReview(reviews[q.id], q)
    if (!review) fresh++
    else if (millis(review.due) <= now.getTime()) due++
  }
  return { due, new: Math.min(fresh, Math.max(0, newRemaining)), totalNew: fresh }
}

/**
 * Build the ordered list of questions for a session.
 * mode: smart | quick | weak. Due cards are most-overdue first.
 */
export function buildQueue({ questions, reviews, mode = 'smart', now = new Date(), newRemaining = DEFAULT_NEW_PER_DAY }) {
  if (!MODES.includes(mode)) throw new Error(`Unknown practice mode: ${mode}`)

  const due = []
  const fresh = []
  const weak = []
  for (const q of questions) {
    const review = activeReview(reviews[q.id], q)
    if (!review) fresh.push(q)
    else if (millis(review.due) <= now.getTime()) due.push({ q, due: millis(review.due) })
    if (review && review.lapses > 0) weak.push({ q, lapses: review.lapses })
  }

  due.sort((a, b) => a.due - b.due)
  const dueQuestions = due.map((d) => d.q)
  const newQuestions = interleave(fresh).slice(0, Math.max(0, newRemaining))

  if (mode === 'weak') {
    return weak.sort((a, b) => b.lapses - a.lapses).map((w) => w.q)
  }
  const queue = [...dueQuestions, ...newQuestions]
  return mode === 'quick' ? queue.slice(0, 10) : queue
}
