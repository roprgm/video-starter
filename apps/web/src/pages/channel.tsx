import { Library } from '@/features/videos/library'
import { libraryLayout } from '@/features/videos/library-layout'
import { runtime } from '#runtime'
import type { Route } from './+types/channel'

export async function loader(args: Route.LoaderArgs) {
  const initial = await runtime(args).videos.list()
  return { initial, initialLayout: libraryLayout(args.request) }
}

export default function ChannelPage({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <title>Public channel</title>
      <Library admin={false} {...loaderData} />
    </>
  )
}
