import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ErrorBox } from '../components/ui.jsx'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const from = useLocation().state?.from || '/'
  const [f, setF] = useState({ id: '', password: '' })
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try { await login(f.id.trim(), f.password); nav(from, { replace: true }) }
    catch (e2) { setErr(e2) } finally { setBusy(false) }
  }
  return (
    <form className="card form" onSubmit={submit}>
      <h2>Welcome back</h2>
      <label>Username or email<input required autoFocus value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} /></label>
      <label>Password<input required type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {err && <ErrorBox error={err} />}
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </form>
  )
}
