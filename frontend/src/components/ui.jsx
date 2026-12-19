import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'

export const Spinner = ({ label = 'Loading…' }) => <div className="center muted"><span className="spin" />{label}</div>
export const Empty = ({ children }) => <div className="empty">{children}</div>
export const ErrorBox = ({ error, onRetry }) => (
  <div className="err"><span>{error?.message || String(error)}</span>{onRetry && <button className="btn sm" onClick={onRetry}>Retry</button>}</div>
)

export const ago = (d) => {
  const s = (Date.now() - new Date(d)) / 1000
  for (const [n, u] of [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute']])
    if (s >= n) { const v = Math.floor(s / n); return `${v} ${u}${v > 1 ? 's' : ''} ago` }
  return 'just now'
}
export const dur = (s = 0) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function useAsync(fn, deps = []) {
  const [s, set] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    set((p) => ({ ...p, loading: true, error: null }))
    fn().then((data) => live && set({ data, error: null, loading: false }),
      (error) => live && set({ data: null, error, loading: false }))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return {
    ...s,
    reload: () => setTick((t) => t + 1),
    setData: (u) => set((p) => ({ ...p, data: typeof u === 'function' ? u(p.data) : u })),
  }
}

// The video list endpoint doesn't populate `owner`, so each card lazily resolves it (cached).
export function VideoCard({ v }) {
  const [owner, setOwner] = useState(null)
  useEffect(() => { api.ownerOf(v._id).then(setOwner) }, [v._id])
  return (
    <Link to={`/watch/${v._id}`} className="card vid">
      <div className="thumb"><img src={v.thumbnail} alt="" loading="lazy" /><span className="tag">{dur(v.duration)}</span></div>
      <div className="meta">
        {owner && <img className="av" src={owner.avatar} alt="" />}
        <div><h3>{v.title}</h3><p className="muted">{owner?.username || '…'} · {v.views ?? 0} views · {ago(v.createdAt)}</p></div>
      </div>
    </Link>
  )
}

export const VideoGrid = ({ videos }) => (
  <div className="grid">{videos.map((v) => <VideoCard key={v._id} v={v} />)}</div>
)
