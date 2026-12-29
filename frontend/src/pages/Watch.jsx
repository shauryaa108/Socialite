import FileInput from '../components/FileInput.jsx'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import EditText from '../components/EditText.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { Spinner, ErrorBox, Empty, ago, useAsync, VideoGrid } from '../components/ui.jsx'

export default function WatchPage() {
  const { id } = useParams()
  return <Watch key={id} />
}

function UpNext({ id }) {
  const r = useAsync(() => api.videos({ limit: 12, sortBy: 'createdAt', sortType: 'desc' }), [])
  const list = (r.data || []).filter((x) => x._id !== id)
  return (
    <aside className="upnext">
      <h3>Up next</h3>
      {list.length ? <VideoGrid videos={list} /> : !r.loading && <p className="muted">No other videos yet.</p>}
    </aside>
  )
}

function Watch() {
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
  const [editing, setEditing] = useState(false)
  const [msg, setMsg] = useState(null)
  const ownerId = video.data?.owner?._id

  const counted = useRef(null)
  useEffect(() => {
    if (counted.current === id) return
    counted.current = id
    api.addView(id).catch(() => {})
  }, [id])
  const [shared, setShared] = useState('')
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setShared('Link copied') }
    catch { setShared(window.location.href) }
  }
  useEffect(() => { if (user) api.addHistory(id).catch(() => {}) }, [id, user])
  useEffect(() => { setLiked(!!video.data?.liked) }, [video.data?._id, video.data?.liked])
  useEffect(() => {
    if (!user) return
    api.playlists(user._id, 1, 50).then(setLists).catch(() => {})
  }, [user, id])
  useEffect(() => {
    if (user && ownerId) api.subscribed().then((c) => setSubbed(c.some((x) => x.user_id === ownerId))).catch(() => {})
  }, [user, ownerId])

  const guard = (fn) => async () => {
    if (!user) return nav('/login', { state: { from: loc.pathname } })
    setMsg(null)
    try { await fn() } catch (e) { setMsg(e.message) }
  }
  const like = guard(async () => { await api.likeVideo(id); video.setData((d) => ({ ...d, liked: !d.liked, likes: d.likes + (d.liked ? -1 : 1) })) })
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
    <div className="theatre">
    <div className="watch">
      <div className="screen">
        <div className="glow" style={{ backgroundImage: `url("${v.thumbnail}")` }} />
        <video className="player" src={v.videoUrl} poster={v.thumbnail} controls />
      </div>
      <h1>{v.title}</h1>
      <div className="row between wrap">
        <Link to={`/c/${v.owner.username}`} className="me"><img src={v.owner.avatar} alt="" />{v.owner.username}</Link>
        <div className="row">
          {user?._id !== ownerId && <button className={`btn sm ${subbed ? 'ghost' : ''}`} onClick={sub}>{subbed ? 'Subscribed' : 'Subscribe'}</button>}
          <button className={`btn sm ${liked ? '' : 'ghost'}`} onClick={like}>{liked ? '♥' : '♡'} {v.likes}</button>
          <button className="btn sm ghost" onClick={guard(async () => setOpen((o) => !o))}>＋ Save</button>
          <button className="btn sm ghost" onClick={share}>Share</button>
        </div>
      </div>
      {user && user._id === ownerId && (
        <div className="row">
          <button className="btn sm ghost" onClick={guard(async () => { const n = await api.togglePublish(id); video.setData((d) => ({ ...d, isPublished: n.isPublished })) })}>{v.isPublished ? 'Hide video' : 'Publish video'}</button>
          <button className="btn sm ghost" onClick={() => setEditing((e) => !e)}>Edit details</button>
          <button className="link" onClick={guard(async () => { if (!window.confirm('Delete this video for good?')) return; await api.deleteVideo(id); nav('/') })}>Delete video</button>
        </div>
      )}
      {editing && user?._id === ownerId && (
        <form className="card pop" onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          if (!form.get('thumbnail').size) form.delete('thumbnail')
          guard(async () => {
            const n = await api.editVideo(id, form)
            video.setData((d) => ({ ...d, title: n.title, description: n.description, thumbnail: n.thumbnail }))
            setEditing(false)
          })()
        }}>
          <input name="newTitle" required maxLength={120} defaultValue={v.title} aria-label="Title" />
          <textarea name="newDescription" required maxLength={5000} rows={4} defaultValue={v.description} aria-label="Description" />
          <FileInput name="thumbnail" type="file" accept="image/*" aria-label="New thumbnail" />
          <button className="btn sm self-end">Save changes</button>
        </form>
      )}
      {shared && <p className="muted" role="status">{shared}</p>}
      {msg && <ErrorBox error={{ message: msg }} />}
      {open && (
        <dialog className="card modal" aria-label="Save to playlist" ref={(d) => { if (d && !d.open) d.showModal() }}
          onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div className="pop">
            <div className="row between">
              <h3>Save to playlist</h3>
              <button className="btn sm ghost" aria-label="Close" onClick={(e) => e.currentTarget.closest('dialog').close()}>✕</button>
            </div>
            {lists.length === 0 && <p className="muted">No playlists yet. Name your first one below.</p>}
            {lists.map((l) => (
              <label key={l._id} className="check"><input type="checkbox" checked={!!l.videos?.includes(id)} onChange={() => toggleList(l)} />{l.name}</label>
            ))}
            <form className="row" onSubmit={(e) => { e.preventDefault(); create() }}>
              <input placeholder="New playlist name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn sm ghost">Create</button>
            </form>
            {msg && <ErrorBox error={{ message: msg }} />}
            <button className="btn self-end" onClick={(e) => e.currentTarget.closest('dialog').close()}>Done</button>
          </div>
        </dialog>
      )}
      <div className="card desc"><b>{v.views ?? 0} views · {ago(v.createdAt)}</b><p>{v.description}</p></div>
      <Comments videoId={id} />
    </div>
    <UpNext id={id} />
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
  const [editId, setEditId] = useState(null)
  const patch = (cid, change) => setItems((p) => p.map((x) => (x._id === cid ? { ...x, ...change } : x)))
  const likeComment = async (c) => {
    try { await api.likeComment(c._id); patch(c._id, { liked: !c.liked, likes: (c.likes || 0) + (c.liked ? -1 : 1) }) }
    catch (error) { setState((s) => ({ ...s, error })) }
  }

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
          <b>{c.owner?.username || 'Member'}</b> <span className="muted">{ago(c.createdAt)}</span>
          {editId === c._id
            ? <EditText initial={c.content} max={1000} onSave={async (content) => { await api.editComment(c._id, content); patch(c._id, { content }) }} onCancel={() => setEditId(null)} />
            : <p>{c.content}</p>}
          {user && <button className="btn sm ghost" onClick={() => likeComment(c)}>{c.liked ? '♥' : '♡'} {c.likes || 0}</button>}{' '}
          {user && (c.owner?._id || c.owner) === user._id && <button className="link" onClick={() => setEditId(c._id)}>Edit</button>}{' '}
          {user && (c.owner?._id || c.owner) === user._id && <button className="link" onClick={() => del(c)}>Delete</button>}
        </div>
      ))}
      {state.loading && <Spinner />}
      {!state.loading && !state.error && items.length === 0 && <Empty>No comments yet.</Empty>}
      {more && <div className="center"><button className="btn ghost sm" onClick={() => setPage((p) => p + 1)}>Load more</button></div>}
    </section>
  )
}
