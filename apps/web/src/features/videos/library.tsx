import {
  ArrowDownWideNarrow,
  ChevronDown,
  Film,
  LayoutGrid,
  List,
  Upload,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import type { Video } from '@app/video'
import { useVideos } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { Button, buttonClass } from '@/components/ui/button'
import { ChoiceMenu } from '@/components/ui/menu'
import { SearchField } from '@/components/ui/search-field'
import { paths } from '@/paths'
import { useVideoDialog } from './actions'
import { VisibilityFilter, type Filter } from './filters'
import { useVideoOptions } from './use-video-options'
import { VideoCard } from './video-card'
import styles from './library.module.css'
import videoStyles from './video.module.css'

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
    <div className={styles.viewOptions}>
      <ChoiceMenu
        options={sortOptions}
        value={sort}
        onChange={onSort}
        className={styles.sort}
        label={`Sort videos, ${sort}`}
        trigger={
          <>
            <ArrowDownWideNarrow size={17} />
            <span>{sort}</span>
            <ChevronDown size={15} />
          </>
        }
      />

      <div className={styles.layout} role="group" aria-label="Video layout">
        <Button
          variant="plain"
          aria-label="Grid view"
          aria-pressed={layout === 'grid'}
          onClick={() => onLayout('grid')}
        >
          <LayoutGrid size={17} />
        </Button>
        <Button
          variant="plain"
          aria-label="List view"
          aria-pressed={layout === 'list'}
          onClick={() => onLayout('list')}
        >
          <List size={19} />
        </Button>
      </div>
    </div>
  )
}

type LibraryProps = { admin: boolean; initial?: Video[] }

function useLibrary({ admin, initial }: LibraryProps) {
  const options = useVideoOptions(admin, initial)
  const { key } = useLocation()

  // Studio tabs share a loader result. Only seed from it once, before any local edits.
  const [seed] = useState(options.initial)
  return useVideos({
    admin,
    initial: admin ? seed : options.initial,
    revision: admin ? `${key}:${options.revision}` : options.revision,
  })
}

export function Library({ admin, initial }: LibraryProps) {
  const { videos: data, error, loading } = useLibrary({ admin, initial })
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('Newest first')
  const [layout, setLayout] = useState<Layout>('grid')

  useEffect(() => {
    if (localStorage.getItem('layout') === 'list') {
      setLayout('list')
    }
  }, [])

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
      <div className={`row ${styles.heading}`}>
        <h1>
          {heading}
          {data && <span className="count">{videos?.length}</span>}
        </h1>
        {admin && (
          <Link className={buttonClass('primary')} to={paths.uploads}>
            <Upload size={17} />
            Upload video
          </Link>
        )}
      </div>

      <div className={styles.controls}>
        <div className={styles.search}>
          <SearchField label="Search videos" value={search} onChange={setSearch} />
        </div>
        {admin && <VisibilityFilter filter={filter} onChange={setFilter} />}
        <ViewOptions sort={sort} onSort={setSort} layout={layout} onLayout={changeLayout} />
      </div>

      {error && (
        <div className={videoStyles.refreshError} role="alert">
          <p>{error}</p>
          <Button variant="secondary" disabled={loading} onClick={invalidateVideos}>
            Try again
          </Button>
        </div>
      )}

      {!data && !error && (
        <div className={styles.grid}>
          {[1, 2, 3].map(key => (
            <div key={key} className={styles.placeholder} />
          ))}
        </div>
      )}

      <div className={styles[layout]}>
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
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          {admin && !data?.length && (
            <Link to={paths.uploads} className={buttonClass('primary')}>
              Upload your first video
            </Link>
          )}
        </section>
      )}
      {dialog}
    </main>
  )
}
