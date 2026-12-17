import { LockKeyhole } from 'lucide-react'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { VisibilityLabel } from '@/components/visibility'
import { VideoPlayer } from '@app/video/player'
import { useVideo } from '@app/video/react'
import { invalidateVideos } from '@app/video/upload'
import { paths } from '@/paths'
import { dateLabel, durationLabel, fileSize } from '@/lib/format'
import type { Video } from '@app/video'
import { Actions, useVideoDialog } from './actions'
import { useVideoOptions } from './use-video-options'
import { BackLink, WatchSkeleton } from './watch-skeleton'

function VideoMetadata({ video, admin }: { video: Video; admin: boolean }) {
  const qualities = video.heights.map(height => `${height}p`).join(' / ')

  return (
    <div className="meta">
      {admin && (
        <>
          <VisibilityLabel value={video.visibility} />
          <span className="dot" />
        </>
      )}
      {dateLabel(video.created)}
      <span className="dot" />
      {durationLabel(video.duration)}
      {admin && (
        <>
          <span className="dot" />
          {fileSize(video.bytes)}
          <span className="dot" />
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
    <main ref={page} className="watch" tabIndex={-1}>
      <BackLink admin={admin} />

      {error && !video && (
        <div className="empty" role="alert">
          <LockKeyhole />
          <h2>{error}</h2>
          <button className="secondary" disabled={loading} onClick={invalidateVideos}>
            Try again
          </button>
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
            <div className="refresh-error" role="alert">
              <p>Could not refresh video details. Playback can continue.</p>
              <button className="secondary" disabled={loading} onClick={invalidateVideos}>
                Try again
              </button>
            </div>
          )}

          <div className="row">
            <h1>{video.title}</h1>
            {admin && <Actions video={video} openDialog={openDialog} />}
          </div>
          <VideoMetadata video={video} admin={admin} />
          {video.description && <p className="description">{video.description}</p>}
        </>
      )}
      {dialog}
    </main>
  )
}
