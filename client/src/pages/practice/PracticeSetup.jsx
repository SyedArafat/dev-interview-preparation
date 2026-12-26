import { useMemo, useState } from 'react'
import { Play, Flame, CheckCircle2, Layers } from 'lucide-react'
import { PRACTICE_MODES, DEFAULT_NEW_PER_DAY, buildQueue, countQueue, activeReview } from '../../lib/practiceQueue'
import { currentStreak, newRemainingToday, dayKey } from '../../lib/practiceStats'
import { formatInterval } from '../../lib/scheduler'

const CAP_KEY = 'dip_practice_new_per_day'
const CAP_OPTIONS = [5, 10, 20, 30]
const DIFFICULTIES = ['all', 'beginner', 'intermediate', 'advanced']

function loadCap() {
  const saved = Number(localStorage.getItem(CAP_KEY))
  return CAP_OPTIONS.includes(saved) ? saved : DEFAULT_NEW_PER_DAY
}

function PracticeSetup({ topics, questions, reviews, stats, onStart }) {
  const [mode, setMode]             = useState('smart')
  const [topicId, setTopicId]       = useState('all')
  const [difficulty, setDifficulty] = useState('all')
  const [cap, setCap]               = useState(loadCap)

  const activeTopicIds = useMemo(() => new Set(topics.map((t) => t.id)), [topics])

  const pool = useMemo(
    () => questions.filter(
      (q) => activeTopicIds.has(q.topicId)
        && (topicId === 'all' || q.topicId === topicId)
        && (difficulty === 'all' || q.difficulty === difficulty),
    ),
    [questions, activeTopicIds, topicId, difficulty],
  )

  const newRemaining = newRemainingToday(stats, cap)
  const counts = useMemo(
    () => countQueue({ questions: pool, reviews, newRemaining }),
    [pool, reviews, newRemaining],
  )
  const queue = useMemo(
    () => buildQueue({ questions: pool, reviews, mode, newRemaining }),
    [pool, reviews, mode, newRemaining],
  )

  const nextDue = useMemo(() => {
    const now = Date.now()
    const upcoming = pool
      .map((q) => activeReview(reviews[q.id], q))
      .filter((r) => r && r.due.getTime() > now)
      .map((r) => r.due.getTime())
    return upcoming.length ? Math.min(...upcoming) - now : null
  }, [pool, reviews])

  const streak = currentStreak(stats)

  function changeCap(value) {
    setCap(value)
    localStorage.setItem(CAP_KEY, String(value))
  }

  return (
    <section className="practice-setup">
      <header className="practice-setup__head">
        <h1 className="practice-title">Practice</h1>
        <p className="practice-sub">
          Recall the answer first, then check yourself. Questions you struggle with come back sooner.
        </p>
      </header>

      <div className="practice-stats">
        <div className="practice-stat">
          <Flame size={16} className="practice-stat__icon practice-stat__icon--streak" />
          <strong>{streak}</strong>
          <span>day streak</span>
        </div>
        <div className="practice-stat">
          <CheckCircle2 size={16} className="practice-stat__icon" />
          <strong>{stats.day === dayKey() ? stats.reviewedToday + stats.newToday : 0}</strong>
          <span>practised today</span>
        </div>
        <div className="practice-stat">
          <Layers size={16} className="practice-stat__icon" />
          <strong>{counts.due}</strong>
          <span>due · {counts.new} new</span>
        </div>
      </div>

      <div className="practice-panel">
        <h2 className="practice-panel__title">Mode</h2>
        <div className="practice-modes" role="radiogroup" aria-label="Practice mode">
          {PRACTICE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              className={`practice-mode ${mode === m.id ? 'practice-mode--active' : ''}`}
              onClick={() => setMode(m.id)}
            >
              <span className="practice-mode__label">{m.label}</span>
              <span className="practice-mode__hint">{m.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="practice-panel practice-filters">
        <label className="practice-field">
          <span>Topic</span>
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
            <option value="all">All topics</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>

        <label className="practice-field">
          <span>Difficulty</span>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d === 'all' ? 'All levels' : d[0].toUpperCase() + d.slice(1)}</option>)}
          </select>
        </label>

        <label className="practice-field">
          <span>New cards per day</span>
          <select value={cap} onChange={(e) => changeCap(Number(e.target.value))}>
            {CAP_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>

      {queue.length > 0 ? (
        <button className="practice-start" onClick={() => onStart(queue, true)}>
          <Play size={16} /> Start · {queue.length} {queue.length === 1 ? 'card' : 'cards'}
        </button>
      ) : (
        <div className="practice-empty">
          <CheckCircle2 size={22} />
          <strong>{mode === 'weak' ? 'No weak spots yet' : "You're all caught up"}</strong>
          <span>
            {mode === 'weak'
              ? 'Cards you rate "Again" will show up here.'
              : nextDue != null
                ? `Next review in ${formatInterval(nextDue)}.`
                : counts.totalNew > 0
                  ? "You've reached today's new-card limit. Raise it above to continue."
                  : 'No questions match these filters.'}
          </span>
        </div>
      )}
    </section>
  )
}

export default PracticeSetup
