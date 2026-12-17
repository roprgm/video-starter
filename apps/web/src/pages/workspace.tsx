import { Activity } from 'react'
import { matchPath, useMatch } from 'react-router'
import { invalidateVideos } from '@app/video/upload'
import { Uploads } from '@/features/upload/uploads'
import { useVideoActions } from '@/features/videos/actions'
import { Library } from '@/features/videos/library'
import { libraryLayout } from '@/features/videos/library-layout'
import { paths } from '@/paths'
import { runtime } from '#runtime'
import type { Route } from './+types/workspace'

export async function loader(args: Route.LoaderArgs) {
  const uploading = matchPath(paths.uploads, new URL(args.request.url).pathname)
  const initial = uploading ? undefined : await runtime(args).videos.list(true)
  return {
    initial,
    capacity: runtime(args).videos.capacity,
    initialLayout: libraryLayout(args.request),
  }
}

// Entering the studio runs the server loader. Switching tabs refreshes the list in place.
export function shouldRevalidate() {
  return false
}

export default function Workspace({ loaderData }: Route.ComponentProps) {
  const actions = useVideoActions(invalidateVideos)
  const uploading = useMatch(paths.uploads)
  const mode = uploading ? 'hidden' : 'visible'

  return (
    <>
      <Activity mode={mode}>
        <Library actions={actions} {...loaderData} />
      </Activity>
      {uploading && <Uploads capacity={loaderData.capacity} />}
    </>
  )
}
