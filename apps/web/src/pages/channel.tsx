import { Library } from '@/features/videos/library'
import { runtime } from '#runtime'
import type { Route } from './+types/channel'

export function loader(args: Route.LoaderArgs) {
  return runtime(args).videos.list()
}

export default function ChannelPage({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <title>Public channel</title>
      <Library admin={false} initial={loaderData} />
    </>
  )
}
