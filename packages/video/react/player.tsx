import { lazy, Suspense, useState, useEffect } from 'react'
import type { Video } from '#video/shared/video.ts'
import { previewBackground, videoPath, posterPath } from '#video/client/videos.ts'
import { useVideo } from './use-video'
import './player.css'

const Playback = import.meta.env.SSR ? null : lazy(() => import('./playback'))

export function VideoPlayer({ video, admin = false }: { video: Video; admin?: boolean }) {
  const base = videoPath(video.id, admin)
  const src = posterPath(video, admin)
  const poster = <img className="video-cover" src={src} alt="" fetchPriority="high" />
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  let content = poster
  if (mounted && Playback) {
    content = (
      <Suspense fallback={poster}>
        <Playback key={base} base={base} poster={src} qualities={video.heights.length} />
      </Suspense>
    )
  }

  return (
    <section
      className="video-player"
      aria-label={video.title}
      style={{ backgroundImage: previewBackground(video.preview) }}
    >
      {content}
    </section>
  )
}

export function VideoEmbed({ id }: { id: string }) {
  const { video, error, loading, reload } = useVideo(id)

  if (video) {
    return <VideoPlayer video={video} />
  }

  return (
    <div className="video-player" aria-busy={loading}>
      {error && (
        <div className="video-playback-error" role="alert">
          <p>{error}</p>
          <button type="button" disabled={loading} onClick={reload}>
            Try again
          </button>
        </div>
      )}
    </div>
  )
}
