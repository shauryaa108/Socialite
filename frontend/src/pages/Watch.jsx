import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import { Spinner, ErrorBox, Empty, ago, useAsync } from '../components/ui.jsx'

export default function Watch() {
  const { id } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const video = useAsync(() => api.video(id), [id])
  const [liked, setLiked] = useState(false)
  const [subbed, setSubbed] = useState(false)
  const [lists, setLists] = useState([])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [msg, setMsg] = useState(null)
  const ownerId = video.data?.owner?._id

  useEffect(() => { // no "am I liked/subscribed?" endpoints exist, so derive from the list endpoints
    if (!user) return
    api.likedVideos().then((l) => setLiked(l.some((x) => x._id === id))).catch(() => {})
    api.playlists(user._id).then(setLists).catch(() => {})
  }, [user, id])
  useEffect(() => {
    if (user && ownerId) api.subscribed().then((c) => setSubbed(c.some((x) => x.user_id === ownerId))).catch(() => {})
  }, [user, ownerId])

  const guard = (fn) => async () => {
    if (!user) return nav('/login', { state: { from: loc.pathname } })
    setMsg(null)
    try { await fn() } catch (e) { setMsg(e.message) }
  }
  const like = guard(async () => { await api.likeVideo(id); setLiked((v) => !v) })
  const sub = guard(async () => { await api.toggleSub(ownerId); setSubbed((v) => !v) })
  const toggleList = (l) => guard(async () => {
    const has = l.videos?.includes(id)
    const next = has ? await api.removeFromPlaylist(id, l._id) : await api.addToPlaylist(id, l._id)
    setLists((p) => p.map((x) => (x._id === l._id ? next : x)))
  })()
  const create = guard(async () => {
    if (!name.trim()) return
    const l = await api.createPlaylist({ name: name.trim() })
    const next = await api.addToPlaylist(id, l._id)
    setLists((p) => [...p, next]); setName('')
  })

  if (video.loading) return <Spinner />
  if (video.error) return <ErrorBox error={video.error} onRetry={video.reload} />
  const v = video.data
  return (
    <div className="watch">
      <video className="player" src={v.videoUrl} poster={v.thumbnail} controls />
      <h1>{v.title}</h1>
      <div className="row between wrap">
        <Link to={`/c/${v.owner.username}`} className="me"><img src={v.owner.avatar} alt="" />{v.owner.username}</Link>
        <div className="row">
          {user?._id !== ownerId && <button className={`btn sm ${subbed ? 'ghost' : ''}`} onClick={sub}>{subbed ? 'Subscribed' : 'Subscribe'}</button>}
          <button className={`btn sm ${liked ? '' : 'ghost'}`} onClick={like}>{liked ? '♥ Liked' : '♡ Like'}</button>
          <button className="btn sm ghost" onClick={guard(async () => setOpen((o) => !o))}>＋ Save</button>
        </div>
      </div>
      {msg && <ErrorBox error={{ message: msg }} />}
      {open && (
        <div className="card pop">
          <h4>Save to playlist</h4>
          {lists.length === 0 && <p className="muted">No playlists yet.</p>}
          {lists.map((l) => (
            <label key={l._id} className="check"><input type="checkbox" checked={!!l.videos?.includes(id)} onChange={() => toggleList(l)} />{l.name}</label>
          ))}
          <div className="row"><input placeholder="New playlist name" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn sm" onClick={create}>Create</button></div>
        </div>
      )}
      <div className="card desc"><b>{v.views ?? 0} views · {ago(v.createdAt)}</b><p>{v.description}</p></div>
      <Comments videoId={id} />
    </div>
  )
}

function Comments({ videoId }) {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState({ loading: true, error: null })

  useEffect(() => {
    let live = true
    setState({ loading: true, error: null })
    api.comments(videoId, page).then((l) => {
      if (!live) return
      setItems((p) => (page === 1 ? l : [...p, ...l])); setMore(l.length === 10); setState({ loading: false, error: null })
    }, (error) => live && setState({ loading: false, error }))
    return () => { live = false }
  }, [videoId, page])

  const post = async (e) => {
    e.preventDefault()
    try { const c = await api.addComment(videoId, text); setItems((p) => [c, ...p]); setText('') }
    catch (err) { setState((s) => ({ ...s, error: err })) }
  }
  const del = async (c) => {
    try { await api.deleteComment(c._id); setItems((p) => p.filter((x) => x._id !== c._id)) }
    catch (err) { setState((s) => ({ ...s, error: err })) }
  }
  return (
    <section>
      <h3>Comments</h3>
      {user ? (
        <form className="row" onSubmit={post}><input required value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment…" /><button className="btn sm">Post</button></form>
      ) : <p className="muted"><Link to="/login" state={{ from: `/watch/${videoId}` }}>Sign in</Link> to comment.</p>}
      {state.error && <ErrorBox error={state.error} />}
      {items.map((c) => (
        <div key={c._id} className="comment">
          {/* the comments endpoint returns owner as a bare id, so we can only label the viewer's own */}
          <b>{c.owner === user?._id ? 'You' : 'Member'}</b> <span className="muted">{ago(c.createdAt)}</span>
          <p>{c.content}</p>
          {c.owner === user?._id && <button className="link" onClick={() => del(c)}>Delete</button>}
        </div>
      ))}
      {state.loading && <Spinner />}
      {!state.loading && !state.error && items.length === 0 && <Empty>No comments yet.</Empty>}
      {more && <div className="center"><button className="btn ghost sm" onClick={() => setPage((p) => p + 1)}>Load more</button></div>}
    </section>
  )
}
