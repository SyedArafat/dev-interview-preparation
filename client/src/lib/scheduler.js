import { fsrs, createEmptyCard } from 'ts-fsrs'

// Rating values follow ts-fsrs: 1 Again, 2 Hard, 3 Good, 4 Easy
export const RATINGS = [
  { value: 1, label: 'Again' },
  { value: 2, label: 'Hard' },
  { value: 3, label: 'Good' },
  { value: 4, label: 'Easy' },
]

const scheduler = fsrs()

/** Plain, Firestore-friendly card state for a question seen for the first time. */
export function newCard(now = new Date()) {
  return createEmptyCard(now)
}

/** Next card state after a rating (1-4). */
export function rate(card, rating, now = new Date()) {
  return scheduler.repeat(card, now)[rating].card
}

/** Short label such as "10m", "4d" or "3mo" for every rating of a card. */
export function previewIntervals(card, now = new Date()) {
  const options = scheduler.repeat(card, now)
  const labels = {}
  for (const { value } of RATINGS) {
    labels[value] = formatInterval(options[value].card.due.getTime() - now.getTime())
  }
  return labels
}

export function formatInterval(ms) {
  const minutes = Math.max(1, Math.round(ms / 60000))
  if (minutes < 60) return `${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d`
  const months = Math.round(days / 30)
  if (months < 12) return `${months}mo`
  return `${(days / 365).toFixed(1).replace(/\.0$/, '')}y`
}
