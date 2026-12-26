import { useState, useEffect } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'

/** Lightweight "is something due?" signal for the header: one stats read per signed-in page load. */
export function usePracticeStatus(uid) {
  const [hasDue, setHasDue] = useState(false)

  useEffect(() => {
    if (!uid) return
    let cancelled = false
    getDoc(doc(db, 'users', uid, 'practice', 'stats'))
      .then((snap) => {
        const nextDue = snap.exists() ? snap.data().nextDue?.toDate?.() : null
        if (!cancelled) setHasDue(Boolean(nextDue) && nextDue.getTime() <= Date.now())
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [uid])

  return uid ? hasDue : false
}
