import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { ErrorBox } from '../components/ui.jsx'

export default function Upload() {
  const nav = useNavigate()
  const [f, setF] = useState({ title: '', description: '' })
  const [video, setVideo] = useState(null)
  const [thumb, setThumb] = useState(null)
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!video || !thumb) return setErr(new Error('Choose both a video file and a thumbnail.'))
    const form = new FormData()
    form.append('title', f.title.trim())
    form.append('description', f.description.trim())
    form.append('videoFile', video) // field names fixed by multer.fields() in video.routes.js
    form.append('thumbnail', thumb)
    setBusy(true); setErr(null)
    try { const v = await api.publish(form); nav(`/watch/${v._id}`) }
    catch (e2) { setErr(e2) } finally { setBusy(false) }
  }
  return (
    <form className="card form" onSubmit={submit}>
      <h2>Upload a video</h2>
      <label>Title<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label>Description<textarea required rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <label>Video file<input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files[0])} /></label>
      <label>Thumbnail<input type="file" accept="image/*" onChange={(e) => setThumb(e.target.files[0])} /></label>
      {err && <ErrorBox error={err} />}
      <button className="btn" disabled={busy}>{busy ? 'Uploading… this can take a while' : 'Publish'}</button>
    </form>
  )
}
