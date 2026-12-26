// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePracticeSession } from './usePracticeSession'

const questions = [
  { id: 'a', topicId: 'js', question: 'A?', answer: 'a', difficulty: 'beginner' },
  { id: 'b', topicId: 'js', question: 'B?', answer: 'b', difficulty: 'beginner' },
]

function setup(save) {
  return renderHook(() => usePracticeSession({ questions, reviews: {}, save }))
}

async function answer(result, rating) {
  act(() => result.current.reveal())
  await act(async () => result.current.rate(rating))
}

describe('usePracticeSession', () => {
  it('ignores a rating until the answer is revealed', () => {
    const { result } = setup(vi.fn())
    act(() => result.current.rate(3))
    expect(result.current.results).toHaveLength(0)
    expect(result.current.current.id).toBe('a')
  })

  it('re-queues a card rated Again and finishes after it is recalled', async () => {
    const save = vi.fn().mockResolvedValue()
    const { result } = setup(save)

    await answer(result, 1) // a: Again -> due in 1m, comes back
    await answer(result, 3) // b: Good
    expect(result.current.finished).toBe(false)
    expect(result.current.current.id).toBe('a')

    await answer(result, 3)
    expect(result.current.finished).toBe(true)
    expect(result.current.results.map((r) => [r.question.id, r.rating])).toEqual([['a', 1], ['b', 3]])
  })

  it('saves the latest card per question once, with new-card counts', async () => {
    const save = vi.fn().mockResolvedValue()
    const { result } = setup(save)
    await answer(result, 1)
    await answer(result, 3)
    await answer(result, 3)

    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    const [entries, counts] = save.mock.calls[0]
    expect(entries.map((e) => e.question.id).sort()).toEqual(['a', 'b'])
    expect(counts).toEqual({ newCards: 2, reviewed: 0 })
    // a was rated twice; the stored card reflects both reviews
    expect(entries.find((e) => e.question.id === 'a').card.reps).toBe(2)
  })

  it('keeps unsaved progress and reports the error when saving fails', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue()
    const { result } = setup(save)
    await answer(result, 3)
    await answer(result, 3)
    await vi.waitFor(() => expect(result.current.saveError).toBeTruthy())

    let ok
    await act(async () => { ok = await result.current.retrySave() })
    expect(ok).toBe(true)
    expect(save).toHaveBeenCalledTimes(2)
    expect(save.mock.calls[1][0]).toHaveLength(2)
    expect(result.current.saveError).toBeNull()
  })

  it('never saves when practising without persistence', async () => {
    const { result } = setup(null)
    await answer(result, 3)
    await answer(result, 3)
    expect(result.current.finished).toBe(true)
    expect(await result.current.retrySave()).toBe(true)
  })
})
