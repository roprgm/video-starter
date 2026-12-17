import { Watch } from '@/features/videos/watch'
import { runtime } from '#runtime'
import type { Route } from './+types/watch'

export async function loader(args: Route.LoaderArgs) {
  return runtime(args).videos.get(args.params.id)
}

export default function WatchPage({ loaderData: video }: Route.ComponentProps) {
  return <Watch key={video.id} admin={false} initial={video} />
}
