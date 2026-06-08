import { useState } from 'react'
import { useAuth } from '../../state/auth.jsx'

export default function Login({ onSwitch }) {
  const { signIn, resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [error, setError] = useState(null)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await signIn({ email, password })
    } catch (err) {
      setError(err.message || 'Failed to sign in')
    } finally {
      setLoading(false)
    }
  }

  const onReset = async () => {
    if (!email) { setError('Enter your email first'); return }
    setError(null)
    setLoading(true)
    try {
      await resetPassword(email)
      setResetSent(true)
    } catch (err) {
      setError(err.message || 'Could not send reset email')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <label>
        <span>Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          autoFocus
        />
      </label>
      <label>
        <span>Password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          minLength={6}
        />
      </label>

      {error && <div className="auth-error">{error}</div>}
      {resetSent && <div className="auth-info">Check your email for a reset link.</div>}

      <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>

      <div className="auth-row">
        <button type="button" className="auth-link" onClick={onReset} disabled={loading}>
          Forgot password?
        </button>
        <button type="button" className="auth-link" onClick={onSwitch}>
          Create an account
        </button>
      </div>
    </form>
  )
}
