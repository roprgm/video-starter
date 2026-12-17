import { Play } from 'lucide-react'
import { Link } from 'react-router'
import { VisibilityLabel } from '@/components/visibility'
import { dateLabel, durationLabel } from '@/lib/format'
import type { Video } from '@app/video'
import { previewBackground, videoPath } from '@app/video/client'
import { watchPath } from '@/paths'
import { Actions, type OpenDialog } from './actions'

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
    <article ref={preserveFocus} className="card">
      <Link
        to={path}
        className="cover"
        style={{ backgroundImage: previewBackground(video.preview) }}
        aria-label={`Play ${video.title}`}
      >
        <img
          src={`${videoPath(video.id, admin)}/poster.jpg`}
          alt=""
          loading={loading}
          decoding="async"
        />
        <span className="play-indicator">
          <Play size={19} fill="currentColor" />
        </span>
        <span className="duration">{durationLabel(video.duration)}</span>
      </Link>

      <div className="info">
        <Link to={path} className="title" title={video.title}>
          {video.title}
        </Link>
        <div className="meta">
          {admin && (
            <>
              <VisibilityLabel value={video.visibility} />
              <span className="dot" />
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
