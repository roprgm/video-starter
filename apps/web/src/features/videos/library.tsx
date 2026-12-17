import {
  ArrowDownWideNarrow,
  Check,
  ChevronDown,
  Film,
  LayoutGrid,
  List,
  Upload,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Popover } from '@/components/ui'
import { useVideos } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { paths } from '@/paths'
import type { Video } from '@app/video'
import { useVideoDialog } from './actions'
import { SearchField, VisibilityFilter, type Filter } from './filters'
import { useVideoOptions } from './use-video-options'
import { VideoCard } from './video-card'

const sorts = {
  'Newest first': (a: Video, b: Video) => b.created - a.created,
  'Oldest first': (a: Video, b: Video) => a.created - b.created,
  'Title A to Z': (a: Video, b: Video) => a.title.localeCompare(b.title),
  'Longest first': (a: Video, b: Video) => b.duration - a.duration,
}

type Sort = keyof typeof sorts
type Layout = 'grid' | 'list'

const sortOptions = Object.keys(sorts) as Sort[]

type ViewOptionsProps = {
  sort: Sort
  onSort: (sort: Sort) => void
  layout: Layout
  onLayout: (layout: Layout) => void
}

function ViewOptions({ sort, onSort, layout, onLayout }: ViewOptionsProps) {
  return (
    <div className="view-options">
      <Popover
        className="sort"
        label={`Sort videos, ${sort}`}
        trigger={
          <>
            <ArrowDownWideNarrow size={17} />
            <span>{sort}</span>
            <ChevronDown size={15} />
          </>
        }
      >
        {sortOptions.map(name => (
          <button key={name} aria-pressed={name === sort} onClick={() => onSort(name)}>
            {name}
            {name === sort && <Check />}
          </button>
        ))}
      </Popover>

      <div className="layout">
        <button
          aria-label="Grid view"
          aria-pressed={layout === 'grid'}
          onClick={() => onLayout('grid')}
        >
          <LayoutGrid size={17} />
        </button>
        <button
          aria-label="List view"
          aria-pressed={layout === 'list'}
          onClick={() => onLayout('list')}
        >
          <List size={19} />
        </button>
      </div>
    </div>
  )
}

export function Library({ admin, initial }: { admin: boolean; initial: Video[] }) {
  const options = useVideoOptions(admin, initial)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('Newest first')
  const [layout, setLayout] = useState<Layout>('grid')

  useEffect(() => {
    if (localStorage.getItem('layout') === 'list') {
      setLayout('list')
    }
  }, [])

  const { videos: data, error, loading } = useVideos(options)
  const { openDialog, dialog } = useVideoDialog(invalidateVideos)
  const heading = admin ? 'Video library' : 'Public channel'

  const query = search.trim().toLowerCase()
  const videos = data
    ?.filter(video => {
      const matchesVisibility = filter === 'all' || filter === video.visibility
      return matchesVisibility && video.title.toLowerCase().includes(query)
    })
    .sort(sorts[sort])

  function clearFilters() {
    setSearch('')
    setFilter('all')
  }

  function changeLayout(mode: Layout) {
    setLayout(mode)
    localStorage.setItem('layout', mode)
  }

  return (
    <main tabIndex={-1}>
      <div className="row heading">
        <h1>
          {heading}
          {data && <span className="count">{videos?.length}</span>}
        </h1>
        {admin && (
          <Link className="primary" to={paths.uploads}>
            <Upload size={17} />
            Upload video
          </Link>
        )}
      </div>

      <div className="controls">
        <SearchField search={search} onChange={setSearch} />
        {admin && <VisibilityFilter filter={filter} onChange={setFilter} />}
        <ViewOptions sort={sort} onSort={setSort} layout={layout} onLayout={changeLayout} />
      </div>

      {error && (
        <div className="refresh-error" role="alert">
          <p>{error}</p>
          <button className="secondary" disabled={loading} onClick={invalidateVideos}>
            Try again
          </button>
        </div>
      )}

      {!data && !error && (
        <div className="grid">
          {[1, 2, 3].map(key => (
            <div key={key} className="placeholder" />
          ))}
        </div>
      )}

      <div className={layout}>
        {videos?.map((video, i) => (
          <VideoCard
            key={video.id}
            video={video}
            admin={admin}
            eager={i < 6}
            openDialog={openDialog}
          />
        ))}
      </div>

      {videos?.length === 0 && (
        <section className="empty">
          <Film size={34} />
          <h2>No videos found</h2>
          {(search || filter !== 'all') && (
            <button className="secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
          {admin && !data?.length && (
            <Link to={paths.uploads} className="primary">
              Upload your first video
            </Link>
          )}
        </section>
      )}
      {dialog}
    </main>
  )
}
