import { useState } from 'react'
import { useAuth } from '../../state/auth.jsx'

export default function Signup({ onSwitch }) {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [verifySent, setVerifySent] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await signUp({ email, password, displayName: name })
      if (data?.user && !data?.session) {
        setVerifySent(true)
      }
    } catch (err) {
      setError(err.message || 'Failed to sign up')
    } finally {
      setLoading(false)
    }
  }

  if (verifySent) {
    return (
      <div className="auth-verify">
        <h3>Check your email</h3>
        <p>We sent a verification link to <strong>{email}</strong>.</p>
        <p className="muted">Click the link in the email to confirm your account, then come back and sign in.</p>
        <button type="button" className="btn btn-primary" onClick={onSwitch}>Back to sign in</button>
      </div>
    )
  }

  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <label>
        <span>Name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What should we call you?"
          autoComplete="name"
          autoFocus
        />
      </label>
      <label>
        <span>Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </label>
      <label>
        <span>Password</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
          minLength={6}
          placeholder="At least 6 characters"
        />
      </label>

      {error && <div className="auth-error">{error}</div>}

      <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
        {loading ? 'Creating account…' : 'Create account'}
      </button>

      <div className="auth-row">
        <span className="muted">Already have an account?</span>
        <button type="button" className="auth-link" onClick={onSwitch}>Sign in</button>
      </div>
    </form>
  )
}
