import { useRef } from 'react'
import { useNavigate } from 'react-router'
import type { Video } from '@app/video'
import { invalidateVideos } from '@app/video/upload'
import { paths } from '@/paths'
import { useVideoActions } from './actions'
import { Watch } from './watch'

export function StudioVideo({ video }: { video: Video }) {
  const page = useRef<HTMLElement>(null)
  const navigate = useNavigate()

  function refresh(deleted?: boolean) {
    // A delete response can arrive after the visitor has left this video.
    if (deleted && page.current) {
      navigate(paths.library, { replace: true })
      return
    }
    invalidateVideos()
  }

  const actions = useVideoActions(refresh)
  return <Watch ref={page} actions={actions} initial={video} />
}
