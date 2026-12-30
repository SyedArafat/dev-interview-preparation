import { useState, useCallback } from 'react'
import { Brain } from 'lucide-react'
import Header from '../../components/Header'
import { AppLoader, LoadingRegion, Skeleton } from '../../components/Loader'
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

/* Mirrors PracticeSetup so nothing jumps when the real screen arrives */
function SetupSkeleton() {
  return (
    <LoadingRegion label="Loading practice" className="practice-setup">
      <div className="practice-skel__head">
        <Skeleton className="practice-skel__title" />
        <Skeleton className="practice-skel__sub" />
      </div>
      <div className="practice-stats">
        {[0, 1, 2].map(i => <Skeleton key={i} className="practice-skel__stat" />)}
      </div>
      <div className="practice-panel">
        <Skeleton w={64} h={11} className="practice-skel__label" />
        <div className="practice-modes">
          {[0, 1, 2].map(i => <Skeleton key={i} className="practice-skel__mode" />)}
        </div>
      </div>
      <div className="practice-panel practice-filters">
        {[0, 1, 2].map(i => <Skeleton key={i} className="practice-skel__field" />)}
      </div>
      <Skeleton className="practice-skel__start" />
    </LoadingRegion>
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
  if (error) {
    return <p className="practice-error">Couldn&apos;t load practice data. Check your connection and try again.</p>
  }
  if (topicsLoading || questionsLoading || reviewsLoading) return <SetupSkeleton />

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
        {loading ? <AppLoader label="Loading practice…" /> : user ? <PracticeApp user={user} /> : <SignInPrompt onSignIn={signInWithGoogle} />}
      </main>
    </div>
  )
}

export default PracticePage
