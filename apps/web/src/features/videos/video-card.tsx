import { Play } from 'lucide-react'
import { Link } from 'react-router'
import type { Video } from '@app/video'
import { previewBackground, videoPath } from '@app/video/client'
import { VisibilityLabel } from '@/components/visibility'
import { dateLabel, durationLabel } from '@/lib/format'
import { watchPath } from '@/paths'
import { Actions, type OpenDialog } from './actions'
import styles from './library.module.css'
import videoStyles from './video.module.css'

type VideoCardProps = {
  video: Video
  admin: boolean
  openDialog: OpenDialog
  eager: boolean
}

// A refresh can remove a card after its dialog has already restored focus.
function preserveFocus(card: HTMLElement) {
  return () => {
    if (card.contains(document.activeElement)) {
      card.closest('main')?.focus({ preventScroll: true })
    }
  }
}

export function VideoCard({ video, admin, openDialog, eager }: VideoCardProps) {
  const path = watchPath(video.id, admin)
  const loading = eager ? 'eager' : 'lazy'

  return (
    <article ref={preserveFocus} className={styles.card}>
      <Link
        to={path}
        className={styles.cover}
        style={{ backgroundImage: previewBackground(video.preview) }}
        aria-label={`Play ${video.title}`}
      >
        <img
          src={`${videoPath(video.id, admin)}/poster.jpg`}
          alt=""
          loading={loading}
          decoding="async"
        />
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

      {admin && <Actions video={video} openDialog={openDialog} />}
    </article>
  )
}
