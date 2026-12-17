import { ArrowDownWideNarrow, ChevronDown, Film, LayoutGrid, List } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import type { Video } from '@app/video'
import { useVideos } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { ChoiceMenu } from '@/components/ui/menu'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { saveLibraryLayout, type Layout } from './library-layout'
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
            <span>{sort}</span>
            <ChevronDown size={15} />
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

export type LibraryProps = {
  admin?: boolean
  initial?: Video[]
  initialLayout: Layout
  headerAction?: ReactNode
  filterControl?: ReactNode
  hasExtraFilter?: boolean
  matchesFilter?: (video: Video) => boolean
  onClearExtraFilter?: () => void
  renderCardActions?: (video: Video) => ReactNode
  emptyAction?: ReactNode
  dialog?: ReactNode
}

export function Library({
  admin = false,
  initial,
  initialLayout,
  headerAction,
  filterControl,
  hasExtraFilter = false,
  matchesFilter,
  onClearExtraFilter,
  renderCardActions,
  emptyAction,
  dialog,
}: LibraryProps) {
  const { videos: data, error, loading } = useLibrary(admin, initial)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('Newest first')
  const [layout, setLayout] = useState(initialLayout)

  const heading = admin ? 'Video library' : 'Public channel'
  const query = search.trim().toLowerCase()
  const videos = data
    ?.filter(video => {
      const allowed = matchesFilter ? matchesFilter(video) : true
      return allowed && video.title.toLowerCase().includes(query)
    })
    .sort(sorts[sort])

  function clearFilters() {
    setSearch('')
    onClearExtraFilter?.()
  }

  function changeLayout(mode: Layout) {
    setLayout(mode)
    saveLibraryLayout(mode)
  }

  return (
    <main tabIndex={-1}>
      <div className={`row ${styles.heading}`}>
        <h1>
          {heading}
          {data && <span className="count">{videos?.length}</span>}
        </h1>
        {headerAction}
      </div>

      <div className={styles.controls}>
        <div className={styles.search}>
          <SearchField label="Search videos" value={search} onChange={setSearch} />
        </div>
        {filterControl}
        <ViewOptions sort={sort} onSort={setSort} layout={layout} onLayout={changeLayout} />
      </div>

      {error && (
        <div className={videoStyles.refreshError} role="alert">
          <p>{error}</p>
          <Button variant="secondary" pending={loading} onClick={invalidateVideos}>
            Try again
          </Button>
        </div>
      )}

      <div className={styles[layout]}>
        {!data &&
          !error &&
          [1, 2, 3].map(key => (
            <div key={key} className={styles.card}>
              <div className={styles.cover} />
            </div>
          ))}
        {videos?.map((video, i) => (
          <VideoCard
            key={video.id}
            video={video}
            admin={admin}
            eager={i < 6}
            actions={renderCardActions?.(video)}
          />
        ))}
      </div>

      {videos?.length === 0 && (
        <section className="empty">
          <Film size={34} />
          <h2>No videos found</h2>
          {(search || hasExtraFilter) && (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
          {!data?.length && emptyAction}
        </section>
      )}
      {dialog}
    </main>
  )
}
