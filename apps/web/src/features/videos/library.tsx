import { ArrowDownWideNarrow, ChevronDown, Film, LayoutGrid, List, Upload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import type { Video } from '@app/video'
import { useVideos } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { Button, buttonClass } from '@/components/ui/button'
import { ChoiceMenu } from '@/components/ui/menu'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { paths } from '@/paths'
import type { VideoActions } from './actions'
import { VisibilityFilter, type Filter } from './filters'
import { saveLibraryLayout, type Layout } from './library-layout'
import { useVideoOptions } from './use-video-options'
import { VideoCard, VideoCardSkeleton } from './video-card'
import styles from './library.module.css'
import videoStyles from './video.module.css'

const sorts = {
  'Newest first': (a: Video, b: Video) => b.created - a.created,
  'Oldest first': (a: Video, b: Video) => a.created - b.created,
  'Title A to Z': (a: Video, b: Video) => a.title.localeCompare(b.title),
  'Longest first': (a: Video, b: Video) => b.duration - a.duration,
}

type Sort = keyof typeof sorts

const sortOptions = Object.keys(sorts) as Sort[]

const layouts = [
  { value: 'grid', label: 'Grid view', icon: <LayoutGrid size={17} /> },
  { value: 'list', label: 'List view', icon: <List size={19} /> },
] as const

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
            <span className={styles.label}>{sort}</span>
            <ChevronDown className={styles.indicator} size={15} />
          </>
        }
      />

      <SegmentedControl
        label="Video layout"
        options={layouts}
        value={layout}
        onChange={onLayout}
      />
    </div>
  )
}

function useLibrary(admin: boolean, initial?: Video[]) {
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

type LibraryProps = { actions?: VideoActions; initial?: Video[]; initialLayout: Layout }

export function Library({ actions, initial, initialLayout }: LibraryProps) {
  const admin = Boolean(actions)
  const { videos: data, error, loading } = useLibrary(admin, initial)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('Newest first')
  const [layout, setLayout] = useState(initialLayout)

  const page = useRef<HTMLElement>(null)

  // A refresh can remove a card after its dialog has already restored focus.
  const preserveFocus = useCallback((card: HTMLElement | null) => {
    if (!card) {
      return
    }
    return () => {
      if (card.contains(document.activeElement)) {
        page.current?.focus({ preventScroll: true })
      }
    }
  }, [])

  const grid = layout === 'grid' ? styles.grid : undefined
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
    saveLibraryLayout(mode)
  }

  return (
    <main ref={page} tabIndex={-1}>
      <div className={`row ${styles.heading}`}>
        <h1>
          {heading}
          {data && <span className={`count ${styles.count}`}>{videos?.length}</span>}
        </h1>
        {admin && (
          <Link className={buttonClass('primary')} to={paths.uploads}>
            <Upload className={styles.uploadIcon} size={17} />
            Upload video
          </Link>
        )}
      </div>

      <div className={styles.controls}>
        <div className={styles.search}>
          <SearchField
            shortcutEnabled={!actions?.dialog}
            label="Search videos"
            value={search}
            onChange={setSearch}
          />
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

      <div className={grid}>
        {!data &&
          !error &&
          [1, 2, 3].map(key => <VideoCardSkeleton key={key} layout={layout} />)}
        {videos?.map((video, i) => (
          <VideoCard
            key={video.id}
            layout={layout}
            video={video}
            ref={preserveFocus}
            eager={i < 6}
            actions={actions}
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
      {actions?.dialog}
    </main>
  )
}
