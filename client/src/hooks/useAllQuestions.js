import { useState, useEffect } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../lib/firebase'

// Fetched once per tab so repeated practice sessions don't re-read the bank.
let cache = null

/** Every active (not soft-deleted) question, normalised like useQuestions. */
export function useAllQuestions() {
  const [questions, setQuestions] = useState(cache || [])
  const [loading, setLoading]     = useState(!cache)
  const [error, setError]         = useState(null)

  useEffect(() => {
    if (cache) return
    let cancelled = false

    async function load() {
      try {
        const snap = await getDocs(collection(db, 'questions'))
        const data = snap.docs
          .map((d) => {
            const docData = d.data()
            return {
              ...docData,
              id: d.id,
              question: docData.question || '',
              answer: docData.answer || '',
              difficulty: (docData.difficulty || 'intermediate').toLowerCase(),
            }
          })
          .filter((q) => q.deletedAt == null)
        cache = data
        if (!cancelled) setQuestions(data)
      } catch (err) {
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  return { questions, loading, error }
}
