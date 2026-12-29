import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Paged from '../components/Paged.jsx'
import EditText from '../components/EditText.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ErrorBox, ago } from '../components/ui.jsx'

export default function Community() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [err, setErr] = useState(null)
  const [posted, setPosted] = useState(0)
  const post = async (e) => {
    e.preventDefault(); setErr(null)
    try {
      await api.tweet(text)
      setPosted((n) => n + 1)
      setText('')
    } catch (e2) { setErr(e2) }
  }
  return (
    <div className="narrow">
      <form className="card form" onSubmit={post}>
        <textarea required maxLength={500} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share something with your community…" />
        <button className="btn sm self-end">Post</button>
        {err && <ErrorBox error={err} />}
      </form>
      <Paged key={posted} load={api.feed} empty="Nothing here yet. Post something or subscribe to a channel.">
        {(items, setItems) => items.map((t) => <Tweet key={t._id} t={{ ...t, author: { ...t.owner, user_id: t.owner?._id } }} me={user} onDelete={(id) => setItems((d) => d.filter((x) => x._id !== id))} />)}
      </Paged>
    </div>
  )
}

export function Tweet({ t, me, onDelete }) {
  const [liked, setLiked] = useState(!!t.liked)
  const [likes, setLikes] = useState(t.likes || 0)
  const [content, setContent] = useState(t.content)
  const [editing, setEditing] = useState(false)
  const [err, setErr] = useState(null)
  const run = (fn) => async () => { try { setErr(null); await fn() } catch (e) { setErr(e) } }
  return (
    <article className="card tweet">
      <img className="av" src={t.author.avatar} alt="" />
      <div className="grow">
        <Link to={`/c/${t.author.username}`}><b>{t.author.username}</b></Link> <span className="muted">{ago(t.createdAt)}</span>
        {editing ? <EditText initial={content} max={500} onSave={async (v) => { await api.editTweet(t._id, v); setContent(v) }} onCancel={() => setEditing(false)} /> : <p>{content}</p>}
        <div className="row">
          <button className={`btn sm ${liked ? '' : 'ghost'}`} onClick={run(async () => { await api.likeTweet(t._id); setLiked(!liked); setLikes(likes + (liked ? -1 : 1)) })}>{liked ? '♥' : '♡'} {likes}</button>
          {t.author.user_id === me._id && <button className="link" onClick={() => setEditing(true)}>Edit</button>}
          {t.author.user_id === me._id && <button className="link" onClick={run(async () => { await api.deleteTweet(t._id); onDelete(t._id) })}>Delete</button>}
        </div>
        {err && <ErrorBox error={err} />}
      </div>
    </article>
  )
}
