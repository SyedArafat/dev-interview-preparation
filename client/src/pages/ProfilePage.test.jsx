// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import Header from '../components/Header'
import BottomNav from '../components/BottomNav'
import ProfilePage from './ProfilePage'

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../hooks/useUserNotes', () => ({
  useUserNotes: () => ({ notes: [], loading: false }),
}))
vi.mock('../hooks/usePracticeStatus', () => ({ usePracticeStatus: () => false }))
vi.mock('../hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'dark', toggleTheme: vi.fn() }),
}))
vi.mock('../lib/firebase', () => ({ auth: {}, db: {} }))

let authState

function renderJourney(path = '/profile') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<Header />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
      <BottomNav />
    </MemoryRouter>
  )
}

beforeEach(() => {
  authState = {
    user: null,
    userDoc: null,
    loading: false,
    signInWithGoogle: vi.fn().mockResolvedValue(),
    signOut: vi.fn(),
  }
  useAuth.mockImplementation(() => authState)
  vi.stubGlobal('localStorage', { getItem: vi.fn().mockReturnValue(null) })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('profile sign-in journey', () => {
  it('navigates from header Sign In to the profile before authenticating', async () => {
    renderJourney('/')
    const signInLink = within(screen.getByRole('banner')).getByRole('link', { name: 'Sign in' })
    expect(signInLink.getAttribute('href')).toBe('/profile')

    fireEvent.click(signInLink)
    expect(await screen.findByRole('heading', { name: 'Sign in to continue' })).toBeTruthy()
    expect(authState.signInWithGoogle).not.toHaveBeenCalled()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' })))
    expect(authState.signInWithGoogle).toHaveBeenCalledTimes(1)
  })

  it('keeps the mobile Profile tab linked to the same signed-out page', async () => {
    renderJourney('/')
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Profile' }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveProperty('textContent', 'Your interview prep, saved and synced')
    expect(screen.getByRole('list', { name: 'Account benefits' }).children).toHaveLength(3)
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(authState.signInWithGoogle).not.toHaveBeenCalled()
  })

  it('disables the Google action while authentication is pending', async () => {
    let finishSignIn
    authState.signInWithGoogle.mockImplementation(() => new Promise(resolve => { finishSignIn = resolve }))
    renderJourney()
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))

    const pending = screen.getByRole('button', { name: 'Signing in…' })
    expect(pending.disabled).toBe(true)
    expect(pending.getAttribute('aria-busy')).toBe('true')
    fireEvent.click(pending)
    expect(authState.signInWithGoogle).toHaveBeenCalledTimes(1)

    await act(async () => finishSignIn())
    expect(screen.getByRole('button', { name: 'Continue with Google' }).disabled).toBe(false)
  })

  it('shows an inline auth failure and allows retrying', async () => {
    authState.signInWithGoogle.mockRejectedValueOnce({ code: 'auth/network-request-failed' })
    renderJourney()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' })))
    expect(screen.getByRole('alert').textContent).toBe('Sign in failed. Please try again.')

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' })))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(authState.signInWithGoogle).toHaveBeenCalledTimes(2)
  })

  it.each(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])(
    'does not show a failure for %s',
    async code => {
      authState.signInWithGoogle.mockRejectedValueOnce({ code })
      renderJourney()
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' })))
      expect(screen.queryByRole('alert')).toBeNull()
      expect(screen.getByRole('button', { name: 'Continue with Google' }).disabled).toBe(false)
    }
  )

  it('allows browsing without authenticating', async () => {
    renderJourney()
    fireEvent.click(screen.getByRole('link', { name: 'Keep browsing without an account' }))
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull()
    expect(authState.signInWithGoogle).not.toHaveBeenCalled()
  })

  it('waits for auth to resolve before offering sign-in', () => {
    authState.loading = true
    renderJourney()
    expect(screen.getByRole('status').textContent).toContain('Loading your profile')
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull()
  })

  it('retains the signed-in profile and header account menu', () => {
    authState.user = { uid: 'user-1', displayName: 'Test User', email: 'test@example.com' }
    renderJourney()
    expect(screen.getByRole('heading', { name: 'Test User' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /My Notes/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()

    fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { expanded: false }))
    expect(screen.getByRole('menuitem', { name: 'View Profile' })).toBeTruthy()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(authState.signOut).toHaveBeenCalledTimes(1)
  })
})

