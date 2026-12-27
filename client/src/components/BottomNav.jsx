import { NavLink, useLocation } from 'react-router-dom'
import { Home, Brain, UserCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { usePracticeStatus } from '../hooks/usePracticeStatus'
import './BottomNav.css'

// Mobile-only tab bar; CSS hides it on wider screens.
function BottomNav() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const hasDue = usePracticeStatus(user?.uid)

  if (pathname.startsWith('/admin')) return null

  return (
    <nav className="bottom-nav" aria-label="Main">
      <NavLink to="/" end className="bottom-nav__item">
        <Home size={21} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/practice" className="bottom-nav__item">
        <span className="bottom-nav__icon">
          <Brain size={21} />
          {hasDue && <span className="bottom-nav__dot" aria-label="Reviews due" />}
        </span>
        <span>Practice</span>
      </NavLink>
      <NavLink to={user ? '/profile' : '/login'} className="bottom-nav__item">
        <UserCircle size={21} />
        <span>{user ? 'Profile' : 'Sign in'}</span>
      </NavLink>
    </nav>
  )
}

export default BottomNav
