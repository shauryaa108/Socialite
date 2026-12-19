import { useEffect, useState } from 'react'
import { api } from '../api'
import { Spinner, Empty, ErrorBox, VideoGrid } from '../components/ui.jsx'

const LIMIT = 12

export default function Home() {
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [videos, setVideos] = useState([])
  const [page, setPage] = useState(1)
  const [more, setMore] = useState(false)
  const [state, setState] = useState({ loading: true, error: null })

  useEffect(() => {
    let live = true
    setState({ loading: true, error: null })
    api.videos({ page, limit: LIMIT, query, sortBy: 'createdAt', sortType: 'desc' }).then(
      (list) => {
        if (!live) return
        setVideos((prev) => (page === 1 ? list : [...prev, ...list]))
        setMore(list.length === LIMIT) // backend returns no total, so a full page implies maybe more
        setState({ loading: false, error: null })
      },
      (error) => live && setState({ loading: false, error }),
    )
    return () => { live = false }
  }, [page, query])

  const search = (e) => { e.preventDefault(); setPage(1); setQuery(q.trim()) }

  return (
    <>
      <section className="hero">
        <h1>Watch, share, connect.</h1>
        <form onSubmit={search} className="row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search videos by title…" />
          <button className="btn">Search</button>
        </form>
      </section>
      {videos.length > 0 && <VideoGrid videos={videos} />}
      {state.loading && <Spinner />}
      {state.error && <ErrorBox error={state.error} onRetry={() => setPage((p) => p)} />}
      {!state.loading && !state.error && videos.length === 0 && <Empty>{query ? `No videos match “${query}”.` : 'No videos yet. Be the first to upload.'}</Empty>}
      {more && !state.loading && <div className="center"><button className="btn ghost" onClick={() => setPage((p) => p + 1)}>Load more</button></div>}
    </>
  )
}
