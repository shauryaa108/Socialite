import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import { Spinner, Empty, ErrorBox, ago, useAsync } from '../components/ui.jsx'

// There is no global tweet feed endpoint: tweets are fetched per user. The feed is therefore
// "you + the channels you subscribe to", merged client-side and sorted by date.
export default function Community() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [err, setErr] = useState(null)
  const feed = useAsync(async () => {
    const subs = await api.subscribed()
    const people = [{ user_id: user._id, username: user.username, avatar: user.avatar }, ...subs]
    const lists = await Promise.all(people.map((p) => api.userTweets(p.user_id).then((t) => t.map((x) => ({ ...x, author: p })))))
    return lists.flat().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  }, [user._id])

  const post = async (e) => {
    e.preventDefault(); setErr(null)
    try {
      const t = await api.tweet(text)
      feed.setData((d) => [{ ...t, author: { user_id: user._id, username: user.username, avatar: user.avatar } }, ...(d || [])])
      setText('')
    } catch (e2) { setErr(e2) }
  }
  return (
    <div className="narrow">
      <form className="card form" onSubmit={post}>
        <textarea required rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share something with your community…" />
        <button className="btn sm self-end">Post</button>
        {err && <ErrorBox error={err} />}
      </form>
      {feed.loading && <Spinner />}
      {feed.error && <ErrorBox error={feed.error} onRetry={feed.reload} />}
      {feed.data?.length === 0 && <Empty>Nothing here yet. Post something or subscribe to a channel.</Empty>}
      {feed.data?.map((t) => <Tweet key={t._id} t={t} me={user} onDelete={(id) => feed.setData((d) => d.filter((x) => x._id !== id))} />)}
    </div>
  )
}

export function Tweet({ t, me, onDelete }) {
  const [liked, setLiked] = useState(false) // backend exposes neither like counts nor "is liked" for tweets
  const [err, setErr] = useState(null)
  const run = (fn) => async () => { try { setErr(null); await fn() } catch (e) { setErr(e) } }
  return (
    <article className="card tweet">
      <img className="av" src={t.author.avatar} alt="" />
      <div className="grow">
        <Link to={`/c/${t.author.username}`}><b>{t.author.username}</b></Link> <span className="muted">{ago(t.createdAt)}</span>
        <p>{t.content}</p>
        <div className="row">
          <button className={`btn sm ${liked ? '' : 'ghost'}`} onClick={run(async () => { await api.likeTweet(t._id); setLiked((v) => !v) })}>{liked ? '♥' : '♡'}</button>
          {t.author.user_id === me._id && <button className="link" onClick={run(async () => { await api.deleteTweet(t._id); onDelete(t._id) })}>Delete</button>}
        </div>
        {err && <ErrorBox error={err} />}
      </div>
    </article>
  )
}
