import { useState, useEffect, useCallback, useRef } from 'react'
import { collection, doc, getDocs, getDoc, writeBatch } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { docToReview, cardToDoc } from '../lib/reviewCodec'
import { EMPTY_STATS, applyPractice } from '../lib/practiceStats'

function statsFromDoc(data) {
  if (!data) return EMPTY_STATS
  return { ...EMPTY_STATS, ...data, nextDue: data.nextDue?.toDate ? data.nextDue.toDate() : null }
}

/**
 * The signed-in user's review cards and practice stats.
 * save() writes a batch and only updates local state once Firestore accepted it.
 */
export function useReviews(uid) {
  const [reviews, setReviews] = useState({})
  const [stats, setStats]     = useState(EMPTY_STATS)
  const [loading, setLoading] = useState(Boolean(uid))
  const [error, setError]     = useState(null)
  const latest = useRef({ reviews: {}, stats: EMPTY_STATS })

  useEffect(() => {
    if (!uid) return
    let cancelled = false

    async function load() {
      try {
        const [reviewSnap, statsSnap] = await Promise.all([
          getDocs(collection(db, 'users', uid, 'reviews')),
          getDoc(doc(db, 'users', uid, 'practice', 'stats')),
        ])
        if (cancelled) return
        const map = {}
        reviewSnap.forEach((d) => { map[d.id] = docToReview(d.data()) })
        const loadedStats = statsFromDoc(statsSnap.exists() ? statsSnap.data() : null)
        latest.current = { reviews: map, stats: loadedStats }
        setReviews(map)
        setStats(loadedStats)
      } catch (err) {
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [uid])

  /**
   * entries: [{ question, card }] latest card state per question.
   * counts: { newCards, reviewed } since the previous successful save.
   */
  const save = useCallback(async (entries, counts) => {
    if (!uid || entries.length === 0) return
    const merged = { ...latest.current.reviews }
    for (const { question, card } of entries) merged[question.id] = { ...cardToDoc(card, question), ...card }

    const dues = Object.values(merged).map((r) => r.due.getTime())
    const nextStats = applyPractice(latest.current.stats, { ...counts, nextDue: new Date(Math.min(...dues)) })

    const batch = writeBatch(db)
    for (const { question, card } of entries) {
      batch.set(doc(db, 'users', uid, 'reviews', question.id), cardToDoc(card, question))
    }
    batch.set(doc(db, 'users', uid, 'practice', 'stats'), nextStats)
    await batch.commit()

    latest.current = { reviews: merged, stats: nextStats }
    setReviews(merged)
    setStats(nextStats)
  }, [uid])

  return { reviews, stats, loading, error, save }
}
