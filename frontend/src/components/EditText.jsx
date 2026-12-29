import { useState } from 'react'

export default function EditText({ initial, max, onSave, onCancel }) {
  const [text, setText] = useState(initial)
  const [err, setErr] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    try { await onSave(text.trim()); onCancel() } catch (x) { setErr(x.message) }
  }
  return (
    <form onSubmit={submit}>
      <textarea required rows={3} maxLength={max} value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit text" />
      <div className="row"><button className="btn sm">Save</button><button type="button" className="btn sm ghost" onClick={onCancel}>Cancel</button>{err && <span className="muted">{err}</span>}</div>
    </form>
  )
}
