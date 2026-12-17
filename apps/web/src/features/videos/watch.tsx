import { LockKeyhole } from 'lucide-react'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import type { Video } from '@app/video'
import { VideoPlayer } from '@app/video/player'
import { useVideo } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { VisibilityLabel } from '@/components/visibility'
import { dateLabel, durationLabel, fileSize } from '@/lib/format'
import { paths } from '@/paths'
import { Actions, useVideoDialog } from './actions'
import { useVideoOptions } from './use-video-options'
import { BackLink, WatchSkeleton } from './watch-skeleton'
import videoStyles from './video.module.css'
import styles from './watch.module.css'

function VideoMetadata({ video, admin }: { video: Video; admin: boolean }) {
  const qualities = video.heights.map(height => `${height}p`).join(' / ')

  return (
    <div className={videoStyles.meta}>
      {admin && (
        <>
          <VisibilityLabel value={video.visibility} />
          <span className={videoStyles.dot} />
        </>
      )}
      {dateLabel(video.created)}
      <span className={videoStyles.dot} />
      {durationLabel(video.duration)}
      {admin && (
        <>
          <span className={videoStyles.dot} />
          {fileSize(video.bytes)}
          <span className={videoStyles.dot} />
          {qualities}
        </>
      )}
    </div>
  )
}

type WatchProps = { admin: boolean; initial: Video }

export function Watch({ admin, initial }: WatchProps) {
  const page = useRef<HTMLElement>(null)
  const navigate = useNavigate()
  const options = useVideoOptions(admin, initial)
  const { video, error, loading } = useVideo(initial.id, options)

  function refresh(deleted?: boolean) {
    // A delete response can arrive after the visitor has left this video.
    if (deleted && page.current) {
      navigate(paths.library, { replace: true })
      return
    }
    invalidateVideos()
  }

  const { openDialog, dialog } = useVideoDialog(refresh)

  if (!video && !error) {
    return <WatchSkeleton admin={admin} />
  }

  return (
    <main ref={page} className={styles.watch} tabIndex={-1}>
      <BackLink admin={admin} />

      {error && !video && (
        <div className="empty" role="alert">
          <LockKeyhole />
          <h2>{error}</h2>
          <Button variant="secondary" disabled={loading} onClick={invalidateVideos}>
            Try again
          </Button>
        </div>
      )}

      {video && (
        <>
          {!admin && (
            <>
              <title>{video.title}</title>
              <meta name="description" content={video.description} />
              {video.visibility === 'unlisted' && <meta name="robots" content="noindex" />}
            </>
          )}
          <VideoPlayer video={video} admin={admin} />

          {error && (
            <div className={videoStyles.refreshError} role="alert">
              <p>Could not refresh video details. Playback can continue.</p>
              <Button variant="secondary" disabled={loading} onClick={invalidateVideos}>
                Try again
              </Button>
            </div>
          )}

          <div className={`row ${styles.heading}`}>
            <h1>{video.title}</h1>
            {admin && <Actions video={video} openDialog={openDialog} />}
          </div>
          <VideoMetadata video={video} admin={admin} />
          {video.description && <p className={styles.description}>{video.description}</p>}
        </>
      )}
      {dialog}
    </main>
  )
}
