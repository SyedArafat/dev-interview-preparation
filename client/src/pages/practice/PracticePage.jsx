import { useState, useCallback, useEffect } from 'react'
import { Loader2, Brain } from 'lucide-react'
import Header from '../../components/Header'
import { useAuth } from '../../contexts/AuthContext'
import { useTopics } from '../../hooks/useTopics'
import { useAllQuestions } from '../../hooks/useAllQuestions'
import { useReviews } from '../../hooks/useReviews'
import PracticeSetup from './PracticeSetup'
import PracticeSession from './PracticeSession'
import './Practice.css'

function SignInPrompt({ onSignIn }) {
  return (
    <section className="practice-setup practice-signin">
      <div className="practice-summary__icon"><Brain size={30} /></div>
      <h1 className="practice-title">Practice mode</h1>
      <p className="practice-sub">
        Sign in to practise with spaced repetition. Your progress is saved to your account and follows you across devices.
      </p>
      <button className="practice-start" onClick={onSignIn}>Sign in with Google</button>
    </section>
  )
}

function Loading() {
  return (
    <div className="practice-loading"><Loader2 size={22} className="spin" /> Loading…</div>
  )
}

function PracticeApp({ user }) {
  const { topics, loading: topicsLoading, error: topicsError } = useTopics()
  const { questions, loading: questionsLoading, error: questionsError } = useAllQuestions()
  const { reviews, stats, loading: reviewsLoading, error: reviewsError, save } = useReviews(user.uid)
  // { questions, persist, id } while a session is running
  const [session, setSession] = useState(null)

  const start = useCallback((queue, persist) => {
    setSession({ queue, persist, id: Date.now() })
  }, [])

  const error = topicsError || questionsError || reviewsError
  useEffect(() => {
    if (error) console.error('Practice mode failed to load:', error)
  }, [error])

  if (error) {
    return (
      <p className="practice-error">
        {error.code === 'permission-denied'
          ? "Firestore denied access to your practice data. The practice rules in firestore.rules need to be deployed (firebase deploy --only firestore:rules)."
          : `Couldn't load practice data${error.code ? ` (${error.code})` : ''}. Check your connection and try again.`}
      </p>
    )
  }
  if (topicsLoading || questionsLoading || reviewsLoading) return <Loading />

  if (session) {
    return (
      <PracticeSession
        key={session.id}
        questions={session.queue}
        reviews={reviews}
        save={session.persist ? save : null}
        topics={topics}
        onExit={() => setSession(null)}
        onRedo={(missed) => start(missed, false)}
      />
    )
  }

  return (
    <PracticeSetup
      topics={topics}
      questions={questions}
      reviews={reviews}
      stats={stats}
      onStart={start}
    />
  )
}

function PracticePage() {
  const { user, loading, signInWithGoogle } = useAuth()

  return (
    <div className="practice-page">
      <Header />
      <main className="container practice-main">
        {loading ? <Loading /> : user ? <PracticeApp user={user} /> : <SignInPrompt onSignIn={signInWithGoogle} />}
      </main>
    </div>
  )
}

export default PracticePage
