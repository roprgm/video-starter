import { Play } from 'lucide-react'
import type { Ref } from 'react'
import { Link } from 'react-router'
import type { Video } from '@app/video'
import { previewBackground, posterPath } from '@app/video/client'
import { VisibilityLabel } from '@/components/visibility'
import { dateLabel, durationLabel } from '@/lib/format'
import { watchPath } from '@/paths'
import type { VideoActions } from './actions'
import type { Layout } from './library-layout'
import styles from './video-card.module.css'
import videoStyles from './video.module.css'

type VideoCardProps = {
  layout: Layout
  video: Video
  ref: Ref<HTMLElement>
  actions?: VideoActions
  eager: boolean
  selected: boolean
  toggle: (id: string) => void
}

export function VideoCardSkeleton({ layout }: { layout: Layout }) {
  return (
    <div className={styles.card} data-layout={layout}>
      <div className={styles.cover} />
    </div>
  )
}

export function VideoCard({
  video, layout, ref, actions, eager, selected, toggle,
}: VideoCardProps) {
  const admin = Boolean(actions)
  const path = watchPath(video.id, admin)
  const loading = eager ? 'eager' : 'lazy'

  return (
    <article data-layout={layout} ref={ref} className={styles.card}>
      {admin && (
        <label className={styles.select}>
          <input
            type="checkbox"
            aria-label={`Select ${video.title}`}
            checked={selected}
            onChange={() => toggle(video.id)}
          />
        </label>
      )}
      <Link
        to={path}
        className={styles.cover}
        style={{ backgroundImage: previewBackground(video.preview) }}
        aria-label={`Play ${video.title}`}
      >
        <img src={posterPath(video, admin)} alt="" loading={loading} decoding="async" />
        <span className={styles.playIndicator}>
          <Play size={19} fill="currentColor" />
        </span>
        <span className={styles.duration}>{durationLabel(video.duration)}</span>
      </Link>

      <div className={styles.info}>
        <Link to={path} className={styles.title} title={video.title}>
          {video.title}
        </Link>
        <div className={videoStyles.meta}>
          {admin && (
            <>
              <VisibilityLabel value={video.visibility} />
              <span className={videoStyles.dot} />
            </>
          )}
          <time dateTime={new Date(video.created).toISOString()}>
            {dateLabel(video.created)}
          </time>
        </div>
      </div>

      {actions?.renderActions(video)}
    </article>
  )
}
