// Converts between ts-fsrs card objects and Firestore review documents.

function toDate(value) {
  if (!value) return null
  if (typeof value.toDate === 'function') return value.toDate()
  return new Date(value)
}

/** Firestore doc data for one reviewed question. */
export function cardToDoc(card, question) {
  return {
    topicId: question.topicId || '',
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ?? null,
    questionUpdatedAt: question.updatedAt ?? null,
  }
}

/** A stored review as used by the queue and scheduler (Timestamps become Dates). */
export function docToReview(data) {
  return {
    ...data,
    due: toDate(data.due),
    last_review: toDate(data.last_review) ?? undefined,
  }
}
