import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ShieldAlert, Lock, User, Loader2, AlertCircle } from 'lucide-react'
import { useAuth } from '@/state/auth'

export default function AdminLogin() {
  const { login, isLoading } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!username.trim() || !password.trim()) {
      setError('Enter your username and password')
      return
    }
    try {
      await login(username.trim(), password.trim())
      navigate('/admin', { replace: true })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed. Check your credentials.'
      setError(message)
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <ShieldAlert size={40} />
        <h1>Admin dashboard</h1>
        <p className="admin-login__sub">Sign in to manage orders, payments and menu.</p>

        <form onSubmit={handleSubmit} noValidate className="admin-login__form">
          {error && (
            <p className="form-error" role="alert">
              <AlertCircle size={16} /> {error}
            </p>
          )}
          <label className="field">
            <span><User size={13} /> Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              autoComplete="username"
              autoFocus
            />
          </label>
          <label className="field">
            <span><Lock size={13} /> Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="btn btn--primary admin-login__submit" disabled={isLoading}>
            {isLoading ? <><Loader2 size={18} className="spin" /> Signing in…</> : 'Sign in'}
          </button>
        </form>

        <Link to="/" className="back-link admin-login__back">← Customer site</Link>
      </div>
    </div>
  )
}
