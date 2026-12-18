import { ArrowDownWideNarrow, ChevronDown, Film, LayoutGrid, List, Upload } from 'lucide-react'
import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import type { Playlist, Video } from '@app/video'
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
import { PlaylistBar, type PlaylistAction } from './playlist-bar'
import { useVideoOptions } from './use-video-options'
import { VideoCard, VideoCardSkeleton } from './video-card'
import styles from './library.module.css'
import videoStyles from './video.module.css'

const PlaylistDialog = lazy(() => import('./playlist-dialog'))

const sorts = {
  'Newest first': (a: Video, b: Video) => b.created - a.created,
  'Oldest first': (a: Video, b: Video) => a.created - b.created,
  'Title A to Z': (a: Video, b: Video) => a.title.localeCompare(b.title),
  'Longest first': (a: Video, b: Video) => b.duration - a.duration,
}

type Sort = keyof typeof sorts | 'Manual order'

const sortOptions = Object.keys(sorts) as Sort[]

const layouts = [
  { value: 'grid', label: 'Grid view', icon: <LayoutGrid size={17} /> },
  { value: 'list', label: 'List view', icon: <List size={19} /> },
] as const

type ViewOptionsProps = {
  playlist: boolean
  sort: Sort
  onSort: (sort: Sort) => void
  layout: Layout
  onLayout: (layout: Layout) => void
}

function ViewOptions({ playlist, sort, onSort, layout, onLayout }: ViewOptionsProps) {
  const options: Sort[] = playlist ? ['Manual order', ...sortOptions] : sortOptions
  return (
    <div className={styles.viewOptions}>
      <ChoiceMenu
        options={options}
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

type LibraryProps = {
  actions?: VideoActions
  initial?: Video[]
  initialPlaylists?: Playlist[]
  initialLayout: Layout
}

function playlistVideos(playlist: Playlist, videos: Video[]) {
  const available = new Map(videos.map(video => [video.id, video]))
  return playlist.videoIds.map(id => available.get(id)).filter(video => video !== undefined)
}

export function Library({ actions, initial, initialPlaylists = [], initialLayout }: LibraryProps) {
  const admin = Boolean(actions)
  const { videos: data, error, loading } = useLibrary(admin, initial)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [params, setParams] = useSearchParams()
  const [playlists, setPlaylists] = useState(initialPlaylists)
  const current = playlists.find(list => list.id === params.get('playlist'))
  const [dialog, open] = useState<PlaylistAction>()
  const [selection, select] = useState<string[]>([])
  const [scope, setScope] = useState(current?.id)
  const [sort, setSort] = useState<Sort>(current ? 'Manual order' : 'Newest first')
  const [layout, setLayout] = useState(initialLayout)

  const page = useRef<HTMLElement>(null)
  const bar = useRef<HTMLDivElement>(null)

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

  function clearFilters() {
    setSearch('')
    setFilter('all')
  }

  if (scope !== current?.id) {
    setScope(current?.id)
    setSort(current ? 'Manual order' : 'Newest first')
    select([])
  }

  const grid = layout === 'grid' ? styles.grid : undefined
  const heading = admin ? 'Video library' : 'Public channel'

  const query = search.trim().toLowerCase()
  const members = current && data ? playlistVideos(current, data) : data
  const videos = members?.filter(video => {
    const matchesVisibility = filter === 'all' || filter === video.visibility
    return matchesVisibility && video.title.toLowerCase().includes(query)
  })
  if (sort !== 'Manual order') {
    videos?.sort(sorts[sort])
  }

  const visible = videos?.map(video => video.id) ?? []
  const selected = visible.filter(id => selection.includes(id))
  const emptyPlaylist = current && !members?.length
  const emptyTitle = emptyPlaylist ? 'This playlist is empty' : 'No videos found'

  function toggle(id: string) {
    if (selection.includes(id)) {
      select(selection.filter(value => value !== id))
    } else {
      select([...selection, id])
    }
  }

  function searchVideos(value: string) {
    select([])
    setSearch(value)
  }

  function filterVideos(value: Filter) {
    select([])
    setFilter(value)
  }

  function choose(id: string) {
    clearFilters()
    setParams(id ? { playlist: id } : {}, { replace: true })
  }

  // The dialog trigger or selection button can disappear on commit.
  function focusBar() {
    requestAnimationFrame(() => bar.current?.querySelector('button')?.focus({ preventScroll: true }))
  }

  function selectVisible(ids: string[]) {
    select(ids)
    focusBar()
  }

  function saved(updated: Playlist[], id?: string) {
    setPlaylists(updated)
    select([])
    if (dialog !== 'order' && dialog !== 'rename') {
      focusBar()
    }
    if (id !== undefined) {
      choose(id)
    } else if (dialog === 'order') {
      setSort('Manual order')
      clearFilters()
    }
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
            shortcutEnabled={!actions?.dialog && !dialog}
            label="Search videos"
            value={search}
            onChange={searchVideos}
          />
        </div>
        {admin && <VisibilityFilter filter={filter} onChange={filterVideos} />}
        <ViewOptions
          playlist={Boolean(current)}
          sort={sort}
          onSort={setSort}
          layout={layout}
          onLayout={changeLayout}
        />
      </div>

      {admin && (
        <PlaylistBar
          ref={bar}
          playlists={playlists}
          current={current}
          count={members?.length ?? 0}
          matches={visible.length}
          selected={selected.length}
          choose={choose}
          selectAll={() => selectVisible(visible)}
          clear={() => selectVisible([])}
          open={open}
        />
      )}

      {error && (
        <div className={videoStyles.refreshError} role="alert">
          <p>{error}</p>
          <Button variant="secondary" pending={loading} onClick={invalidateVideos}>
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
            selected={selection.includes(video.id)}
            toggle={toggle}
          />
        ))}
      </div>

      {videos?.length === 0 && (
        <section className="empty">
          <Film size={34} />
          <h2>{emptyTitle}</h2>
          {emptyPlaylist && !!data?.length && (
            <>
              <p>Select videos in your library, then choose Add to playlist.</p>
              <Button variant="secondary" onClick={() => choose('')}>
                Browse all videos
              </Button>
            </>
          )}
          {!emptyPlaylist && (search || filter !== 'all') && (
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
      {dialog && (
        <Suspense>
          <PlaylistDialog
            action={dialog}
            playlists={playlists}
            current={current}
            members={members ?? []}
            selected={selected}
            saved={saved}
            close={() => open(undefined)}
          />
        </Suspense>
      )}
      {actions?.dialog}
    </main>
  )
}
