import { useCallback, useEffect, useState } from 'react'
import { Spinner, Empty, ErrorBox } from './ui.jsx'

export default function Paged({ load, size = 10, empty, children }) {
  const [items, setItems] = useState([])
  const [s, set] = useState({ page: 0, more: false, loading: true, error: null })
  const fetchPage = useCallback((page) => {
    set((p) => ({ ...p, loading: true, error: null }))
    load(page).then((l) => {
      setItems((old) => (page === 1 ? l : [...old, ...l.filter((x) => !old.some((o) => o._id === x._id))]))
      set({ page, more: l.length === size, loading: false, error: null })
    }, (error) => set((p) => ({ ...p, loading: false, error })))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => fetchPage(1), [fetchPage])
  return (
    <>
      {items.length > 0 && children(items, setItems)}
      {s.loading && <Spinner />}
      {s.error && <ErrorBox error={s.error} onRetry={() => fetchPage(s.page + 1)} />}
      {!s.loading && !s.error && !items.length && <Empty>{empty}</Empty>}
      {s.more && !s.loading && <div className="center"><button className="btn ghost" onClick={() => fetchPage(s.page + 1)}>Load more</button></div>}
    </>
  )
}
