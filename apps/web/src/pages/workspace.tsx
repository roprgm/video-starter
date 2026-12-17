import { Activity } from 'react'
import { matchPath, useMatch } from 'react-router'
import { Uploads } from '@/features/upload/uploads'
import { Library } from '@/features/videos/library'
import { paths } from '@/paths'
import { runtime } from '#runtime'
import type { Route } from './+types/workspace'

export function loader(args: Route.LoaderArgs) {
  if (matchPath(paths.uploads, new URL(args.request.url).pathname)) {
    return null
  }
  return runtime(args).videos.list(true)
}

// Entering the studio runs the server loader. Switching tabs refreshes the list in place.
export function shouldRevalidate() {
  return false
}

export default function Workspace({ loaderData }: Route.ComponentProps) {
  const uploading = useMatch(paths.uploads)
  const mode = uploading ? 'hidden' : 'visible'

  return (
    <>
      <Activity mode={mode}>
        <Library admin initial={loaderData ?? undefined} />
      </Activity>
      {uploading && <Uploads />}
    </>
  )
}
