import { useCallback, useEffect, useReducer } from 'react'
import type { Video } from '#video/shared/video.ts'
import { getVideo, listVideos } from '#video/client/videos.ts'
import { useData } from './use-data'

type Options<T> = {
  admin?: boolean
  /** Change this key to refresh without clearing the previous result. */
  revision?: number | string
  /** Pass the same reference until a new snapshot arrives. Omit it to fetch on mount. */
  initial?: T
}

function usePendingQuality(video: Video | undefined, loading: boolean, reload: () => void) {
  useEffect(() => {
    if (!video?.pending || loading) {
      return
    }

    // A visitor on another device cannot receive the uploader's local queue updates.
    const delay = Date.now() - video.created < 60000 ? 5000 : 30000

    function check() {
      if (!document.hidden && navigator.onLine) {
        reload()
      }
    }

    const timer = window.setTimeout(check, delay)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
    }
  }, [video, loading, reload])
}

export function useVideo(
  id: string,
  { admin = false, revision = 0, initial }: Options<Video> = {},
) {
  const [updates, reload] = useReducer(value => value + 1, 0)
  const load = useCallback((signal: AbortSignal) => getVideo(id, admin, signal), [id, admin])
  const { data: video, error, loading } = useData(load, `${revision}:${updates}`, initial)
  usePendingQuality(video, loading, reload)
  return { video, error, loading, reload }
}

export function useVideos({ admin = false, revision = 0, initial }: Options<Video[]> = {}) {
  const [updates, reload] = useReducer(value => value + 1, 0)
  const load = useCallback((signal: AbortSignal) => listVideos(admin, signal), [admin])
  const { data: videos, error, loading } = useData(load, `${revision}:${updates}`, initial)
  return { videos, error, loading, reload }
}
