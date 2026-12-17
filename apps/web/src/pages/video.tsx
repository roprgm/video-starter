import { Suspense } from 'react'
import { Await, useRevalidator } from 'react-router'
import { runtime } from '#runtime'
import type { Video } from '@app/video'
import { Button } from '@/components/ui/button'
import { StudioWatch } from '@/features/videos/studio-watch'
import { BackLink, WatchSkeleton } from '@/features/videos/watch-skeleton'
import type { Route } from './+types/video'

async function loadVideo(args: Route.LoaderArgs) {
  try {
    return await runtime(args).videos.get(args.params.id, true)
  } catch (reason) {
    if (reason instanceof Response && reason.status === 404) {
      return null
    }
    throw reason
  }
}

export function loader(args: Route.LoaderArgs) {
  return { video: loadVideo(args) }
}

function LoadFailure() {
  const { state, revalidate } = useRevalidator()
  return (
    <main className="empty" role="alert">
      <h2>Could not load this video.</h2>
      <Button variant="secondary" pending={state !== 'idle'} onClick={() => revalidate()}>
        Try again
      </Button>
    </main>
  )
}

function renderVideo(video: Video | null) {
  if (!video) {
    return (
      <main className="empty">
        <h1>Video not found</h1>
        <BackLink admin />
      </main>
    )
  }
  return <StudioWatch initial={video} />
}

export default function VideoPage({ params, loaderData }: Route.ComponentProps) {
  return (
    <Suspense key={params.id} fallback={<WatchSkeleton admin />}>
      <Await resolve={loaderData.video} errorElement={<LoadFailure />}>
        {renderVideo}
      </Await>
    </Suspense>
  )
}
