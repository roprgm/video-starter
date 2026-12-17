import { useRef } from 'react'
import { useNavigate } from 'react-router'
import type { Video } from '@app/video'
import { invalidateVideos } from '@app/video/upload'
import { paths } from '@/paths'
import { Actions, useVideoDialog } from './actions'
import { Watch } from './watch'

export function StudioWatch({ initial }: { initial: Video }) {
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

  const { openDialog, dialog } = useVideoDialog(refresh)

  return (
    <Watch
      admin
      initial={initial}
      pageRef={page}
      renderActions={video => <Actions video={video} openDialog={openDialog} />}
      dialog={dialog}
    />
  )
}
