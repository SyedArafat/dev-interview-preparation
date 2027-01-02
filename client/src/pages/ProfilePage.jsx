import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  User, Calendar, Edit3, Check, X, Camera,
  StickyNote, BookOpen, ChevronRight, Loader2,
  LogOut, ArrowLeft, FileText, Hash,
  Brain, Smartphone, ShieldCheck, Sparkles,
} from 'lucide-react'
import { updateProfile } from 'firebase/auth'
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { useAuth } from '../contexts/AuthContext'
import { useUserNotes } from '../hooks/useUserNotes'
import Header from '../components/Header'
import { AppLoader, LoadingRegion, Skeleton } from '../components/Loader'
import './ProfilePage.css'

const DIFF_COLOR = {
  beginner:     { bg: 'rgba(16,185,129,0.12)',  color: '#10b981' },
  intermediate: { bg: 'rgba(245,158,11,0.12)',  color: '#f59e0b' },
  advanced:     { bg: 'rgba(239,68,68,0.12)',   color: '#ef4444' },
}

const FEATURES = [
  {
    icon: StickyNote,
    title: 'Private notes',
    text: 'Attach your own notes to any question. Only you can see them.',
  },
  {
    icon: Brain,
    title: 'Spaced-repetition practice',
    text: 'Review each question just before you would forget it.',
  },
  {
    icon: Smartphone,
    title: 'Synced across devices',
    text: 'Your notes and practice schedule follow you from phone to desktop.',
  },
]

function EditableField({ label, icon: Icon, value, onSave, placeholder }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => { if (editing) inputRef.current?.focus() }, [editing])
  useEffect(() => { setDraft(value) }, [value])

  async function handleSave() {
    if (draft.trim() === value) { setEditing(false); return }
    setSaving(true)
    await onSave(draft.trim())
    setSaving(false)
    setEditing(false)
  }

  return (
    <div className="profile-field">
      <span className="profile-field__label"><Icon size={13} />{label}</span>
      {editing ? (
        <div className="profile-field__edit-row">
          <input
            ref={inputRef}
            className="profile-field__input"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={placeholder}
            onKeyDown={e => {
              if (e.key === 'Enter') handleSave()
              if (e.key === 'Escape') { setDraft(value); setEditing(false) }
            }}
          />
          <button className="profile-field__action profile-field__action--save" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={13} className="spin" /> : <Check size={13} />}
          </button>
          <button className="profile-field__action profile-field__action--cancel" onClick={() => { setDraft(value); setEditing(false) }}>
            <X size={13} />
          </button>
        </div>
      ) : (
        <div className="profile-field__view-row">
          <span className="profile-field__value">
            {value || <span className="profile-field__empty">{placeholder}</span>}
          </span>
          <button className="profile-field__edit-btn" onClick={() => setEditing(true)}><Edit3 size={12} /></button>
        </div>
      )}
    </div>
  )
}

function AvatarSection({ user, onUpdatePhoto }) {
  const [editing, setEditing] = useState(false)
  const [url, setUrl] = useState(user.photoURL || '')
  const [saving, setSaving] = useState(false)
  const [imgError, setImgError] = useState(false)
  const initials = (user.displayName || user.email || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  async function handleSave() {
    setSaving(true)
    await onUpdatePhoto(url.trim())
    setSaving(false)
    setEditing(false)
    setImgError(false)
  }

  return (
    <div className="profile-avatar-section">
      <div className="profile-avatar-wrap">
        {user.photoURL && !imgError
          ? <img src={user.photoURL} alt="avatar" className="profile-avatar" referrerPolicy="no-referrer" onError={() => setImgError(true)} />
          : <div className="profile-avatar profile-avatar--initials">{initials}</div>
        }
        <button className="profile-avatar-edit-btn" onClick={() => setEditing(p => !p)} title="Change photo">
          <Camera size={14} />
        </button>
      </div>
      {editing && (
        <div className="profile-avatar-url-form">
          <input
            className="profile-field__input"
            placeholder="Paste image URL..."
            value={url}
            onChange={e => setUrl(e.target.value)}
            autoFocus
            onKeyDown={e => {
              if (e.key === 'Enter') handleSave()
              if (e.key === 'Escape') setEditing(false)
            }}
          />
          <div className="profile-avatar-url-btns">
            <button className="profile-field__action profile-field__action--save" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 size={13} className="spin" /> : <Check size={13} />}
              <span>Apply</span>
            </button>
            <button className="profile-field__action profile-field__action--cancel" onClick={() => setEditing(false)}>
              <X size={13} />
            </button>
          </div>
          <p className="profile-avatar-hint">Paste any public image URL. Your Google photo is used by default.</p>
        </div>
      )}
    </div>
  )
}

function NoteCard({ note }) {
  const [expanded, setExpanded] = useState(false)
  const diff = DIFF_COLOR[note.difficulty] || {}
  const hasMore = note.content.length > 140

  return (
    <div className="note-card">
      <div className="note-card__header">
        <div className="note-card__meta">
          {note.questionTopic && (
            <Link to={`/topic/${note.questionTopic}`} className="note-card__topic-badge">
              <Hash size={10} />{note.questionTopic}
            </Link>
          )}
          {note.difficulty && (
            <span className="note-card__diff" style={{ background: diff.bg, color: diff.color }}>
              {note.difficulty}
            </span>
          )}
        </div>
        <Link to={`/topic/${note.questionTopic}`} className="note-card__question">
          <FileText size={12} />
          {note.questionText}
          <ChevronRight size={12} className="note-card__arrow" />
        </Link>
      </div>
      <div className="note-card__body">
        <pre className="note-card__content">
          {expanded || !hasMore ? note.content : `${note.content.slice(0, 140)}...`}
        </pre>
        {hasMore && (
          <button className="note-card__expand" onClick={() => setExpanded(p => !p)}>
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>
    </div>
  )
}

function NotesSkeleton() {
  return (
    <LoadingRegion label="Loading notes" className="profile-notes-list">
      {[72, 54, 86].map(width => (
        <div key={width} className="note-skel">
          <div className="note-skel__meta">
            <Skeleton w={72} h={20} r={999} />
            <Skeleton w={88} h={20} r={999} />
          </div>
          <Skeleton h={14} w={`${width}%`} />
          <Skeleton className="note-skel__body" />
        </div>
      ))}
    </LoadingRegion>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}


export default function ProfilePage() {
  const { user, userDoc, signOut, signInWithGoogle, loading: authLoading } = useAuth()
  const { notes, loading: notesLoading } = useUserNotes(user?.uid)
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('notes')
  const [saveError, setSaveError] = useState('')
  const [signingIn, setSigningIn] = useState(false)
  const [signInError, setSignInError] = useState('')

  async function handleGoogleSignIn() {
    setSignInError('')
    setSigningIn(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        setSignInError('Sign in failed. Please try again.')
      }
    } finally {
      setSigningIn(false)
    }
  }

  if (authLoading) return (
    <div className="profile-page">
      <Header />
      <AppLoader label="Loading your profile…" />
    </div>
  )

  if (!user) return (
    <div className="profile-page">
      <Header />
      <main className="container profile-main">
        <div className="auth">
          <section className="auth__intro">
            <div className="auth__heading">
              <span className="auth__eyebrow"><Sparkles size={13} aria-hidden="true" />Free account</span>
              <h1 className="auth__title">
                Your interview prep, <span>saved and synced</span>
              </h1>
              <p className="auth__lead">
                Sign in to keep your notes and practice schedule with you on every device.
              </p>
            </div>
            <ul className="auth__features" aria-label="Account benefits">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="auth__feature">
                  <span className="auth__feature-icon"><Icon size={18} aria-hidden="true" /></span>
                  <div>
                    <p className="auth__feature-title">{title}</p>
                    <p className="auth__feature-text">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="auth__card" aria-labelledby="auth-card-title">
            <div className="auth__logo" aria-hidden="true">&lt;/&gt;</div>
            <h2 id="auth-card-title" className="auth__card-title">Sign in to continue</h2>
            <p className="auth__card-sub">Use your Google account. There is no password to remember.</p>

            {signInError && <p className="auth__error" role="alert">{signInError}</p>}

            <button className="auth__google" onClick={handleGoogleSignIn} disabled={signingIn} aria-busy={signingIn}>
              {signingIn ? <Loader2 size={18} className="spin" aria-hidden="true" /> : <GoogleIcon />}
              <span>{signingIn ? 'Signing in…' : 'Continue with Google'}</span>
            </button>

            <p className="auth__fine">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>We only store your name, email and profile photo. Your notes stay private to you.</span>
            </p>

            <Link to="/" className="auth__skip">Keep browsing without an account</Link>
          </section>
        </div>
      </main>
    </div>
  )

  async function handleUpdateName(newName) {
    setSaveError('')
    try {
      await updateProfile(auth.currentUser, { displayName: newName })
      await updateDoc(doc(db, 'users', user.uid), { displayName: newName, updatedAt: serverTimestamp() })
    } catch (err) { setSaveError(err.message) }
  }

  async function handleUpdatePhoto(newUrl) {
    setSaveError('')
    try {
      await updateProfile(auth.currentUser, { photoURL: newUrl })
      await updateDoc(doc(db, 'users', user.uid), { photoURL: newUrl, updatedAt: serverTimestamp() })
    } catch (err) { setSaveError(err.message) }
  }

  const joinDate = userDoc?.createdAt?.toDate
    ? userDoc.createdAt.toDate().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'Member'

  const doneCount = Object.keys(JSON.parse(localStorage.getItem('dip_read_questions') || '{}')).length

  return (
    <div className="profile-page">
      <Header />
      <main className="container profile-main">
        <button className="back-btn profile-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Back
        </button>

        <div className="profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-sidebar__cover" aria-hidden="true" />
            <div className="profile-sidebar__body">
              <AvatarSection user={user} onUpdatePhoto={handleUpdatePhoto} />
              <div className="profile-identity">
                <h1 className="profile-name">{user.displayName || 'Your Name'}</h1>
                <p className="profile-email">{user.email}</p>
              </div>
              <div className="profile-stats">
                <div className="profile-stat">
                  <span className="profile-stat__icon"><StickyNote size={15} /></span>
                  <div className="profile-stat__text">
                    <span className="profile-stat__val">{notes.length}</span>
                    <span className="profile-stat__label">Notes</span>
                  </div>
                </div>
                <div className="profile-stat">
                  <span className="profile-stat__icon profile-stat__icon--green"><Check size={15} /></span>
                  <div className="profile-stat__text">
                    <span className="profile-stat__val">{doneCount}</span>
                    <span className="profile-stat__label">Done</span>
                  </div>
                </div>
              </div>
              <div className="profile-fields">
                <EditableField
                  label="Display name" icon={User}
                  value={user.displayName || ''}
                  onSave={handleUpdateName}
                  placeholder="Add your name..."
                />
                <div className="profile-field">
                  <span className="profile-field__label"><Calendar size={13} />Joined</span>
                  <div className="profile-field__view-row">
                    <span className="profile-field__value profile-field__value--muted">{joinDate}</span>
                  </div>
                </div>
              </div>
              {saveError && <p className="profile-error">{saveError}</p>}
              <button className="profile-signout-btn" onClick={() => { signOut(); navigate('/') }}>
                <LogOut size={14} />Sign out
              </button>
            </div>
          </aside>

          <div className="profile-content">
            <div className="profile-tabs">
              <button
                className={`profile-tab ${activeTab === 'notes' ? 'profile-tab--active' : ''}`}
                onClick={() => setActiveTab('notes')}
              >
                <StickyNote size={14} />My Notes
                <span className="profile-tab__count">{notes.length}</span>
              </button>
              <button
                className={`profile-tab ${activeTab === 'topics' ? 'profile-tab--active' : ''}`}
                onClick={() => setActiveTab('topics')}
              >
                <BookOpen size={14} />Topics
              </button>
            </div>

            {activeTab === 'notes' && (
              notesLoading
                ? <NotesSkeleton />
                : notes.length === 0
                  ? (
                    <div className="profile-empty">
                      <StickyNote size={32} className="profile-empty__icon" />
                      <p className="profile-empty__title">No notes yet</p>
                      <p className="profile-empty__sub">Open any question and click <strong>My Note</strong> to start.</p>
                      <Link to="/" className="profile-empty__cta">Browse topics →</Link>
                    </div>
                  )
                  : (
                    <div className="profile-notes-list">
                      {notes.map(note => <NoteCard key={note.id} note={note} />)}
                    </div>
                  )
            )}

            {activeTab === 'topics' && (
              <div className="profile-empty">
                <BookOpen size={32} className="profile-empty__icon" />
                <p className="profile-empty__title">Topic progress</p>
                <p className="profile-empty__sub">Your per-topic completion stats will appear here soon.</p>
                <Link to="/" className="profile-empty__cta">Browse topics →</Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

