import { api } from '../api'
import { Spinner, Empty, ErrorBox, VideoGrid, useAsync } from '../components/ui.jsx'

export default function History() {
  const r = useAsync(api.history, [])
  if (r.loading) return <Spinner />
  if (r.error) return <ErrorBox error={r.error} onRetry={r.reload} />
  return (
    <>
      <h1>Watch history</h1>
      {r.data.length ? <VideoGrid videos={r.data} /> : <Empty>Videos you watch will show up here.</Empty>}
    </>
  )
}
