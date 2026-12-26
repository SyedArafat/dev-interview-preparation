import { useState, useRef, useCallback, useEffect } from 'react'
import { newCard, rate, previewIntervals } from '../lib/scheduler'
import { activeReview } from '../lib/practiceQueue'

const FLUSH_EVERY = 10

/**
 * State machine for one practice session.
 * questions: ordered queue; reviews: stored cards by question id.
 * save(entries, counts): persists progress; pass null for practice that must not change the schedule.
 */
export function usePracticeSession({ questions, reviews, save }) {
  const [queue, setQueue]         = useState(questions)
  const [index, setIndex]         = useState(0)
  const [revealed, setRevealed]   = useState(false)
  const [typed, setTyped]         = useState('')
  const [results, setResults]     = useState([])
  const [saveError, setSaveError] = useState(null)

  const cards      = useRef(new Map())
  const isNew      = useRef(new Map())
  const pending    = useRef(new Map())
  const counts     = useRef({ newCards: 0, reviewed: 0 })
  const ratedCount = useRef(0)
  const flushing   = useRef(false)

  // Lazy one-time snapshot of the stored cards; the session works on its own copy afterwards.
  const initialised = useRef(false)
  if (!initialised.current) {
    initialised.current = true
    for (const q of questions) {
      const stored = activeReview(reviews[q.id], q)
      isNew.current.set(q.id, !stored)
      cards.current.set(q.id, stored || newCard())
    }
  }

  const flush = useCallback(async () => {
    if (!save || pending.current.size === 0) return true
    if (flushing.current) return false
    flushing.current = true
    const entries = [...pending.current.values()]
    const sent = { ...counts.current }
    try {
      await save(entries, sent)
      for (const { question } of entries) pending.current.delete(question.id)
      counts.current = {
        newCards: counts.current.newCards - sent.newCards,
        reviewed: counts.current.reviewed - sent.reviewed,
      }
      setSaveError(null)
      return true
    } catch (err) {
      setSaveError(err)
      return false
    } finally {
      flushing.current = false
    }
  }, [save])

  const finished = index >= queue.length

  useEffect(() => {
    if (finished && queue.length > 0) flush()
  }, [finished, queue.length, flush])

  const current = finished ? null : queue[index]
  const currentCard = current ? cards.current.get(current.id) : null

  const reveal = useCallback(() => setRevealed(true), [])

  const submitRating = useCallback((value) => {
    if (!current || !revealed) return
    const now = new Date()
    const next = rate(cards.current.get(current.id), value, now)
    cards.current.set(current.id, next)
    if (save) pending.current.set(current.id, { question: current, card: next })

    const firstTime = !results.some((r) => r.question.id === current.id)
    if (firstTime) {
      const fresh = isNew.current.get(current.id)
      setResults((prev) => [...prev, { question: current, rating: value, isNew: fresh }])
      if (fresh) counts.current.newCards += 1
      else counts.current.reviewed += 1
    }

    // Missed cards come back at the end of the session until they are recalled.
    if (value === 1) setQueue((prev) => [...prev, current])
    setIndex((i) => i + 1)
    setRevealed(false)
    setTyped('')

    ratedCount.current += 1
    if (ratedCount.current % FLUSH_EVERY === 0) flush()
  }, [current, revealed, results, save, flush])

  return {
    current,
    revealed,
    typed,
    setTyped,
    reveal,
    rate: submitRating,
    intervals: currentCard ? previewIntervals(currentCard) : null,
    finished,
    results,
    total: new Set(questions.map((q) => q.id)).size,
    position: results.length + (finished ? 0 : 1),
    saveError,
    retrySave: flush,
  }
}
