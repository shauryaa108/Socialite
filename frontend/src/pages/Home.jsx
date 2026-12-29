import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { VideoGrid } from '../components/ui.jsx'
import Paged from '../components/Paged.jsx'

const SORTS = [['createdAt', 'Latest'], ['views', 'Most viewed'], ['duration', 'Longest']]

export default function Home() {
  const query = useSearchParams()[0].get('q') || ''
  const [sortBy, setSort] = useState('createdAt')
  return (
    <>
      <div className="chips">
        {SORTS.map(([key, label]) => <button key={key} className={`btn sm ${key === sortBy ? '' : 'ghost'}`} aria-pressed={key === sortBy} onClick={() => setSort(key)}>{label}</button>)}
      </div>
      <Paged key={query + sortBy} size={12} load={(page) => api.videos({ page, limit: 12, query, sortBy, sortType: 'desc' })} empty={query ? `No videos match “${query}”.` : 'No videos yet. Be the first to upload.'}>
        {(videos) => <VideoGrid videos={videos} />}
      </Paged>
    </>
  )
}
