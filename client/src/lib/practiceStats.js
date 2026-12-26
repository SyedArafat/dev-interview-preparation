const DAY_MS = 86400000

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function previousDay(key) {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(new Date(y, m - 1, d, 12).getTime() - DAY_MS))
}

export const EMPTY_STATS = {
  day: '',
  newToday: 0,
  reviewedToday: 0,
  streak: 0,
  lastPracticeDay: '',
  nextDue: null,
}

/** New cards the user may still start today. */
export function newRemainingToday(stats, cap, now = new Date()) {
  const used = stats.day === dayKey(now) ? stats.newToday : 0
  return Math.max(0, cap - used)
}

/**
 * Stats after a flush of reviews: resets daily counters on a new day,
 * extends the streak when the last practice day was yesterday, restarts it otherwise.
 */
export function applyPractice(stats, { newCards, reviewed, nextDue }, now = new Date()) {
  const today = dayKey(now)
  const sameDay = stats.day === today
  let streak = stats.streak || 0
  if (stats.lastPracticeDay !== today) {
    streak = stats.lastPracticeDay === previousDay(today) ? streak + 1 : 1
  }
  return {
    day: today,
    newToday: (sameDay ? stats.newToday : 0) + newCards,
    reviewedToday: (sameDay ? stats.reviewedToday : 0) + reviewed,
    streak,
    lastPracticeDay: today,
    nextDue: nextDue ?? stats.nextDue ?? null,
  }
}

/** The streak shown to the user: it lapses once a whole day is missed. */
export function currentStreak(stats, now = new Date()) {
  const today = dayKey(now)
  if (stats.lastPracticeDay === today || stats.lastPracticeDay === previousDay(today)) return stats.streak || 0
  return 0
}
