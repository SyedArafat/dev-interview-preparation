import { useEffect } from 'react'
import { Eye, X, AlertCircle } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/atom-one-dark.css'
import { RATINGS } from '../../lib/scheduler'
import { usePracticeSession } from '../../hooks/usePracticeSession'
import PracticeSummary from './PracticeSummary'

const RATING_CLASS = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' }

function PracticeSession({ questions, reviews, save, topics, onExit, onRedo }) {
  const session = usePracticeSession({ questions, reviews, save })
  const { current, revealed, typed, setTyped, reveal, rate, intervals, finished, results, total, saveError, retrySave } = session

  async function leave() {
    const saved = await retrySave()
    if (saved || window.confirm("Your progress couldn't be saved. Leave anyway?")) onExit()
  }

  useEffect(() => {
    if (finished) return
    function onKey(e) {
      const inTextarea = e.target.tagName === 'TEXTAREA'
      if (e.altKey || (e.metaKey && !inTextarea)) return
      if (!revealed) {
        if (inTextarea) {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); reveal() }
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          reveal()
        }
      } else if (!inTextarea && ['1', '2', '3', '4'].includes(e.key)) {
        rate(Number(e.key))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished, revealed, reveal, rate])

  if (finished) {
    return (
      <PracticeSummary
        results={results}
        topics={topics}
        saveError={saveError}
        retrySave={retrySave}
        onExit={onExit}
        onRedo={onRedo}
        persisted={Boolean(save)}
      />
    )
  }

  const topic = topics.find((t) => t.id === current.topicId)
  const pct = Math.round((results.length / total) * 100)

  return (
    <section className="practice-session">
      <div className="practice-session__bar">
        <button className="practice-iconbtn" onClick={leave} aria-label="End session">
          <X size={18} />
        </button>
        <div className="practice-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="practice-progress__fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="practice-session__count">{results.length}/{total}</span>
      </div>

      {saveError && (
        <div className="practice-banner" role="alert">
          <AlertCircle size={15} />
          <span>Progress not saved yet.</span>
          <button onClick={retrySave}>Retry</button>
        </div>
      )}

      <article className="practice-card">
        <div className="practice-card__meta">
          {topic && <span className="practice-card__topic">{topic.name}</span>}
          <span className={`practice-card__diff practice-card__diff--${current.difficulty}`}>{current.difficulty}</span>
        </div>

        <h2 className="practice-card__question">{current.question}</h2>

        {!revealed ? (
          <>
            <textarea
              className="practice-card__input"
              placeholder="Say or type your answer first (optional) — recalling is what makes it stick."
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              rows={4}
              autoFocus
            />
            <button className="practice-reveal" onClick={reveal}>
              <Eye size={16} /> Show answer <kbd>Space</kbd>
            </button>
          </>
        ) : (
          <>
            {typed.trim() && (
              <div className="practice-card__yours">
                <span className="practice-card__label">Your answer</span>
                <p>{typed}</p>
              </div>
            )}
            <div className="practice-card__answer">
              <span className="practice-card__label">Answer</span>
              <div className="answer-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
                  {current.answer}
                </ReactMarkdown>
              </div>
            </div>
          </>
        )}
      </article>

      {revealed && (
        <div className="practice-rate">
          <p className="practice-rate__prompt">How well did you recall it?</p>
          <div className="practice-rate__buttons">
            {RATINGS.map(({ value, label }) => (
              <button
                key={value}
                className={`practice-rate__btn practice-rate__btn--${RATING_CLASS[value]}`}
                onClick={() => rate(value)}
              >
                <span className="practice-rate__label">{label}</span>
                <span className="practice-rate__interval">{intervals?.[value]}</span>
                <kbd>{value}</kbd>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default PracticeSession
