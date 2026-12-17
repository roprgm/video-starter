import { Library } from '@/features/videos/library'
import { runtime } from '#runtime'
import type { Route } from './+types/library'

export function loader(args: Route.LoaderArgs) {
  return runtime(args).videos.list(true)
}

export default function LibraryPage({ loaderData }: Route.ComponentProps) {
  return <Library admin initial={loaderData} />
}
