import FileInput from '../components/FileInput.jsx'
import { useState } from 'react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'

function Section({ title, action, onSave, children }) {
  const [msg, setMsg] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    setMsg('Saving…')
    try { await onSave(new FormData(form)); setMsg('Saved'); form.reset() } catch (err) { setMsg(err.message) }
  }
  return (
    <form className="card form" onSubmit={submit}>
      <h3>{title}</h3>
      {children}
      <button className="btn sm self-end">{action}</button>
      <p className="muted" role="status">{msg}</p>
    </form>
  )
}

export default function Settings() {
  const { user } = useAuth()
  const image = (path) => async (form) => { await api.updateImage(path, form); window.location.reload() }
  return (
    <div className="narrow">
      <h1>Settings</h1>
      <Section title="Account" action="Save details" onSave={async (f) => { await api.updateAccount(Object.fromEntries(f)); window.location.reload() }}>
        <label>Full name<input name="newfullname" placeholder={user.fullName} /></label>
        <label>Email<input name="newemail" type="email" placeholder={user.email} /></label>
      </Section>
      <Section title="Password" action="Change password" onSave={(f) => api.changePassword(Object.fromEntries(f))}>
        <label>Current password<input name="oldPassword" type="password" required /></label>
        <label>New password<input name="newPassword" type="password" minLength={6} required /></label>
      </Section>
      <Section title="Profile picture" action="Upload picture" onSave={image('update-avatar')}>
        <FileInput name="avatar" type="file" accept="image/*" required aria-label="Profile picture" />
      </Section>
      <Section title="Cover image" action="Upload cover" onSave={image('update-cover-image')}>
        <FileInput name="coverImage" type="file" accept="image/*" required aria-label="Cover image" />
      </Section>
    </div>
  )
}
