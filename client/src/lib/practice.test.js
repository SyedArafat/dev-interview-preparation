import { describe, it, expect } from 'vitest'
import { newCard, rate, previewIntervals, formatInterval } from './scheduler'
import { applyPractice, currentStreak, newRemainingToday, EMPTY_STATS } from './practiceStats'
import { buildQueue, countQueue, interleave, isStale } from './practiceQueue'

const NOW = new Date('2026-01-10T10:00:00Z')
const q = (id, topicId = 'js', extra = {}) => ({ id, topicId, ...extra })
const review = (dueOffsetMs, extra = {}) => ({
  due: new Date(NOW.getTime() + dueOffsetMs),
  lapses: 0,
  questionUpdatedAt: null,
  ...extra,
})

describe('scheduler', () => {
  it('pushes a Good review further out than an Again review', () => {
    const graduated = rate(rate(newCard(NOW), 3, NOW), 3, new Date(NOW.getTime() + 11 * 60000))
    const again = rate(graduated, 1, NOW)
    const good = rate(graduated, 3, NOW)
    expect(good.due.getTime()).toBeGreaterThan(again.due.getTime())
    expect(good.reps).toBeGreaterThan(graduated.reps)
  })

  it('previews an interval label for every rating', () => {
    const labels = previewIntervals(newCard(NOW), NOW)
    expect(Object.keys(labels)).toEqual(['1', '2', '3', '4'])
    expect(labels[1]).toBe('1m')
  })

  it('formats intervals', () => {
    expect(formatInterval(10 * 60000)).toBe('10m')
    expect(formatInterval(3 * 3600000)).toBe('3h')
    expect(formatInterval(4 * 86400000)).toBe('4d')
    expect(formatInterval(90 * 86400000)).toBe('3mo')
  })
})

describe('practiceQueue', () => {
  const questions = [q('a'), q('b'), q('c'), q('d')]

  it('puts due cards before new ones and skips cards not yet due', () => {
    const reviews = { a: review(-1000), b: review(86400000) }
    const queue = buildQueue({ questions, reviews, now: NOW })
    expect(queue.map((x) => x.id)).toEqual(['a', 'c', 'd'])
  })

  it('orders due cards most overdue first', () => {
    const reviews = { a: review(-1000), b: review(-9000) }
    expect(buildQueue({ questions, reviews, now: NOW, newRemaining: 0 }).map((x) => x.id)).toEqual(['b', 'a'])
  })

  it('caps new cards and the quick session', () => {
    const many = Array.from({ length: 30 }, (_, i) => q(`n${i}`))
    expect(buildQueue({ questions: many, reviews: {}, now: NOW, newRemaining: 4 })).toHaveLength(4)
    expect(buildQueue({ questions: many, reviews: {}, mode: 'quick', now: NOW, newRemaining: 30 })).toHaveLength(10)
  })

  it('weak mode returns only lapsed cards, worst first', () => {
    const reviews = { a: review(86400000, { lapses: 1 }), b: review(86400000, { lapses: 3 }), c: review(0) }
    expect(buildQueue({ questions, reviews, mode: 'weak', now: NOW }).map((x) => x.id)).toEqual(['b', 'a'])
  })

  it('treats a review as new when the question was edited afterwards', () => {
    const edited = q('a', 'js', { updatedAt: new Date('2026-01-09T00:00:00Z') })
    const stale = review(86400000, { questionUpdatedAt: new Date('2026-01-01T00:00:00Z') })
    expect(isStale(stale, edited)).toBe(true)
    expect(buildQueue({ questions: [edited], reviews: { a: stale }, now: NOW }).map((x) => x.id)).toEqual(['a'])
    expect(isStale(stale, q('a'))).toBe(false)
  })

  it('interleaves topics round-robin', () => {
    const out = interleave([q('a1', 'a'), q('a2', 'a'), q('b1', 'b'), q('b2', 'b')])
    expect(out.map((x) => x.id)).toEqual(['a1', 'b1', 'a2', 'b2'])
  })

  it('counts due and new with the daily cap', () => {
    const reviews = { a: review(-1000) }
    expect(countQueue({ questions, reviews, now: NOW, newRemaining: 2 })).toEqual({ due: 1, new: 2, totalNew: 3 })
  })
})

describe('practiceStats', () => {
  const day = (iso) => new Date(`${iso}T12:00:00`)

  it('starts a streak, extends it on consecutive days and restarts after a gap', () => {
    let stats = applyPractice(EMPTY_STATS, { newCards: 2, reviewed: 3 }, day('2026-01-10'))
    expect(stats).toMatchObject({ streak: 1, newToday: 2, reviewedToday: 3 })
    stats = applyPractice(stats, { newCards: 1, reviewed: 1 }, day('2026-01-10'))
    expect(stats).toMatchObject({ streak: 1, newToday: 3, reviewedToday: 4 })
    stats = applyPractice(stats, { newCards: 1, reviewed: 0 }, day('2026-01-11'))
    expect(stats).toMatchObject({ streak: 2, newToday: 1 })
    stats = applyPractice(stats, { newCards: 0, reviewed: 1 }, day('2026-01-14'))
    expect(stats.streak).toBe(1)
  })

  it('shows a lapsed streak as 0 and applies the daily new-card cap', () => {
    const stats = applyPractice(EMPTY_STATS, { newCards: 4, reviewed: 0 }, day('2026-01-10'))
    expect(currentStreak(stats, day('2026-01-11'))).toBe(1)
    expect(currentStreak(stats, day('2026-01-12'))).toBe(0)
    expect(newRemainingToday(stats, 10, day('2026-01-10'))).toBe(6)
    expect(newRemainingToday(stats, 10, day('2026-01-11'))).toBe(10)
  })
})
