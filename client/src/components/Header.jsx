import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sun, Moon, LogOut, ChevronDown, UserCircle, Brain } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../contexts/AuthContext'
import { usePracticeStatus } from '../hooks/usePracticeStatus'
import './Header.css'

// Simple GitHub mark SVG (no external dependency)
function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  )
}

/* ── User Avatar Dropdown ─────────────────────────────── */
function UserMenu({ user, signOut }) {
  const [open, setOpen] = useState(false)
  const ref             = useRef(null)
  const navigate        = useNavigate()

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const initials = (user.displayName || user.email || '?')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="user-menu" ref={ref}>
      <button
        className="user-menu__trigger"
        onClick={() => setOpen(p => !p)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User'}
            className="user-menu__avatar"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="user-menu__initials">{initials}</span>
        )}
        <ChevronDown size={13} className={`user-menu__chevron ${open ? 'user-menu__chevron--open' : ''}`} />
      </button>

      {open && (
        <div className="user-menu__dropdown" role="menu">
          <div className="user-menu__profile">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="user-menu__profile-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="user-menu__profile-initials">{initials}</span>
            )}
            <div className="user-menu__profile-info">
              <span className="user-menu__name">{user.displayName || 'User'}</span>
              <span className="user-menu__email">{user.email}</span>
            </div>
          </div>

          <div className="user-menu__divider" />

          <button
            className="user-menu__item"
            role="menuitem"
            onClick={() => { setOpen(false); navigate('/profile') }}
          >
            <UserCircle size={14} />
            View Profile
          </button>

          <div className="user-menu__divider" />

          <button
            className="user-menu__item user-menu__item--danger"
            role="menuitem"
            onClick={() => { setOpen(false); signOut() }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}

/* ── Header ───────────────────────────────────────────── */
function Header() {
  const { theme, toggleTheme }          = useTheme()
  const { user, loading, signOut } = useAuth()
  const hasDue = usePracticeStatus(user?.uid)

  return (
    <header className="header">
      <div className="header__inner container">
        <Link to="/" className="header__logo">
          <span className="header__logo-icon" aria-hidden="true">&lt;/&gt;</span>
          <span className="header__logo-text">
            Dev Interview <span>Prep</span>
          </span>
        </Link>

        <nav className="header__nav">
          <Link to="/practice" className="header__nav-link header__nav-link--practice">
            <Brain size={16} />
            <span>Practice</span>
            {hasDue && <span className="header__due-dot" aria-label="Reviews due" />}
          </Link>

          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="header__nav-link"
          >
            <GitHubIcon />
            <span>GitHub</span>
          </a>

          {/* Theme Toggle */}
          <button
            className="header__theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {/* Auth area */}
          {!loading && (
            user ? (
              <UserMenu user={user} signOut={signOut} />
            ) : (
              <Link to="/profile" className="header__btn-signin" aria-label="Sign in">
                <UserCircle size={16} aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            )
          )}

          {/* Get Pro — Coming Soon */}
          <div className="header__pro-wrap" title="Coming soon">
            <button className="header__btn-pro" disabled>
              Get Pro
            </button>
            <span className="header__pro-badge">Soon</span>
          </div>
        </nav>
      </div>
    </header>
  )
}

export default Header
