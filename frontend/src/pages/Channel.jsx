import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import { Spinner, Empty, ErrorBox, VideoGrid, useAsync } from '../components/ui.jsx'
import { Tweet } from './Community.jsx'

export default function Channel() {
  const { username } = useParams()
  const { user } = useAuth()
  const ch = useAsync(() => api.channel(username), [username])
  const [tab, setTab] = useState('videos')
  const [subbed, setSubbed] = useState(false)
  const [delta, setDelta] = useState(0)
  const [err, setErr] = useState(null)
  const c = ch.data
  const mine = !!user && c?._id === user._id

  useEffect(() => { setTab('videos'); setDelta(0) }, [username])
  useEffect(() => { // `isSubscribed` from the channel endpoint is always false (route isn't behind verifyJWT)
    if (user && c) api.subscribed().then((l) => setSubbed(l.some((x) => x.user_id === c._id))).catch(() => {})
  }, [user, c])

  if (ch.loading) return <Spinner />
  if (ch.error) return <ErrorBox error={ch.error} onRetry={ch.reload} />
  const toggle = async () => {
    try { setErr(null); await api.toggleSub(c._id); setDelta((d) => d + (subbed ? -1 : 1)); setSubbed(!subbed) } catch (e) { setErr(e) }
  }
  const tabs = ['videos', 'posts', ...(mine ? ['dashboard', 'playlists', 'liked'] : [])]
  return (
    <>
      <div className="cover" style={c.coverImage ? { backgroundImage: `url(${c.coverImage})` } : undefined} />
      <div className="row between wrap profile">
        <div className="row"><img className="av xl" src={c.avatar} alt="" /><div><h1>{c.fullName}</h1><p className="muted">@{c.username} · {c.subscribersCount + delta} subscribers</p></div></div>
        {!mine && <button className={`btn ${subbed ? 'ghost' : ''}`} onClick={() => (user ? toggle() : setErr(new Error('Sign in to subscribe.')))}>{subbed ? 'Subscribed' : 'Subscribe'}</button>}
      </div>
      {err && <ErrorBox error={err} />}
      <div className="tabs">{tabs.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === 'videos' && <Videos fetcher={() => api.videos({ userId: c._id, sortBy: 'createdAt', sortType: 'desc', limit: 24 })} key={c._id} />}
      {tab === 'posts' && <Posts c={c} user={user} />}
      {tab === 'dashboard' && <Stats id={c._id} />}
      {tab === 'playlists' && <Playlists id={c._id} />}
      {tab === 'liked' && <Videos fetcher={api.likedVideos} empty="You haven't liked any videos yet." />}
    </>
  )
}

function Videos({ fetcher, empty = 'No videos yet.' }) {
  const r = useAsync(fetcher, [])
  if (r.loading) return <Spinner />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  return r.data.length ? <VideoGrid videos={r.data} /> : <Empty>{empty}</Empty>
}

function Posts({ c, user }) {
  const r = useAsync(() => (user ? api.userTweets(c._id) : Promise.reject(new Error('Sign in to view posts.'))), [c._id, user?._id])
  if (r.loading) return <Spinner />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  const author = { user_id: c._id, username: c.username, avatar: c.avatar }
  return r.data.length ? <div className="narrow">{r.data.map((t) => <Tweet key={t._id} t={{ ...t, author }} me={user} onDelete={(id) => r.setData((d) => d.filter((x) => x._id !== id))} />)}</div> : <Empty>No posts yet.</Empty>
}

function Stats({ id }) {
  const r = useAsync(() => api.stats(id), [id])
  if (r.loading) return <Spinner />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  const s = r.data
  return (
    <div className="stats">
      {[['Videos', s.totalVideos], ['Views', s.totalViews], ['Likes', s.totalLikes], ['Subscribers', s.subscriberCount]].map(([k, v]) => (
        <div key={k} className="card stat"><b>{v}</b><span className="muted">{k}</span></div>
      ))}
    </div>
  )
}

function Playlists({ id }) {
  const r = useAsync(() => api.playlists(id), [id])
  const [open, setOpen] = useState(null)
  if (r.loading) return <Spinner />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  if (!r.data.length) return <Empty>No playlists yet. Create one from any video’s “Save” menu.</Empty>
  return (
    <>
      <div className="grid">
        {r.data.map((p) => (
          <button key={p._id} className="card plist" onClick={() => setOpen(open === p._id ? null : p._id)}>
            <h3>{p.name}</h3><p className="muted">{p.videos.length} video{p.videos.length === 1 ? '' : 's'}{p.description ? ` · ${p.description}` : ''}</p>
          </button>
        ))}
      </div>
      {open && <PlaylistVideos key={open} ids={r.data.find((p) => p._id === open).videos} />}
    </>
  )
}

function PlaylistVideos({ ids }) {
  const r = useAsync(() => Promise.all(ids.map((i) => api.video(i).catch(() => null))).then((l) => l.filter(Boolean)), [ids.join()])
  if (r.loading) return <Spinner />
  return r.data.length ? <VideoGrid videos={r.data} /> : <Empty>This playlist is empty.</Empty>
}
