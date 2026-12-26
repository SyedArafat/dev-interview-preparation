import { useMemo } from 'react'
import { Trophy, RotateCcw, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react'

const LABELS = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' }

function PracticeSummary({ results, topics, saveError, retrySave, onExit, onRedo, persisted }) {
  const counts = useMemo(() => {
    const c = { 1: 0, 2: 0, 3: 0, 4: 0 }
    for (const r of results) c[r.rating] += 1
    return c
  }, [results])

  const recalled = counts[3] + counts[4]
  const accuracy = results.length ? Math.round((recalled / results.length) * 100) : 0

  const missed = useMemo(() => results.filter((r) => r.rating <= 2).map((r) => r.question), [results])

  const weakTopics = useMemo(() => {
    const byTopic = new Map()
    for (const { question, rating } of results) {
      const entry = byTopic.get(question.topicId) || { total: 0, missed: 0 }
      entry.total += 1
      if (rating <= 2) entry.missed += 1
      byTopic.set(question.topicId, entry)
    }
    return [...byTopic.entries()]
      .filter(([, v]) => v.missed > 0)
      .sort((a, b) => b[1].missed / b[1].total - a[1].missed / a[1].total)
      .slice(0, 3)
      .map(([id, v]) => ({ name: topics.find((t) => t.id === id)?.name || id, ...v }))
  }, [results, topics])

  return (
    <section className="practice-summary">
      <div className="practice-summary__icon"><Trophy size={30} /></div>
      <h1 className="practice-title">Session complete</h1>
      <p className="practice-sub">
        You recalled <strong>{recalled}</strong> of <strong>{results.length}</strong> ({accuracy}%).
      </p>

      <div className="practice-summary__grid">
        {Object.entries(LABELS).map(([value, label]) => (
          <div key={value} className={`practice-summary__stat practice-summary__stat--${label.toLowerCase()}`}>
            <strong>{counts[value]}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {weakTopics.length > 0 && (
        <div className="practice-panel">
          <h2 className="practice-panel__title">Needs more work</h2>
          <ul className="practice-weak">
            {weakTopics.map((t) => (
              <li key={t.name}><span>{t.name}</span><span>{t.missed} of {t.total} missed</span></li>
            ))}
          </ul>
        </div>
      )}

      {persisted && !saveError && (
        <p className="practice-saved"><CheckCircle2 size={14} /> Progress saved</p>
      )}
      {saveError && (
        <div className="practice-banner" role="alert">
          <AlertCircle size={15} />
          <span>Progress not saved yet.</span>
          <button onClick={retrySave}>Retry</button>
        </div>
      )}

      <div className="practice-summary__actions">
        {missed.length > 0 && (
          <button className="practice-start" onClick={() => onRedo(missed)}>
            <RotateCcw size={16} /> Redo {missed.length} missed
          </button>
        )}
        <button className="practice-secondary" onClick={onExit}>
          <ArrowLeft size={16} /> Back to practice
        </button>
      </div>
      {missed.length > 0 && (
        <p className="practice-note">Redoing missed cards is extra practice and does not change your review schedule.</p>
      )}
    </section>
  )
}

export default PracticeSummary
