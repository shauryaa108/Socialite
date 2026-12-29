import FileInput from '../components/FileInput.jsx'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ErrorBox } from '../components/ui.jsx'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [f, setF] = useState({ fullName: '', username: '', email: '', password: '' })
  const [avatar, setAvatar] = useState(null)
  const [cover, setCover] = useState(null)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!avatar) return setErr(new Error('An avatar image is required.'))
    const form = new FormData()
    Object.entries(f).forEach(([k, v]) => form.append(k, v.trim ? v.trim() : v))
    form.append('avatar', avatar)
    if (cover) form.append('coverImage', cover)
    setBusy(true); setErr(null)
    try { await register(form, f.username.trim(), f.password); nav('/', { replace: true }) }
    catch (e2) { setErr(e2) } finally { setBusy(false) }
  }
  return (
    <form className="card form" onSubmit={submit}>
      <h2>Create your account</h2>
      <label>Full name<input required value={f.fullName} onChange={set('fullName')} /></label>
      <label>Username<input required value={f.username} onChange={set('username')} /></label>
      <label>Email<input required type="email" value={f.email} onChange={set('email')} /></label>
      <label>Password<input required type="password" minLength={6} value={f.password} onChange={set('password')} /></label>
      <label>Avatar (required)<FileInput type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files[0])} /></label>
      <label>Cover image (optional)<FileInput type="file" accept="image/*" onChange={(e) => setCover(e.target.files[0])} /></label>
      {err && <ErrorBox error={err} />}
      <button className="btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      <p className="muted">Already a member? <Link to="/login">Sign in</Link></p>
    </form>
  )
}
