import { runtime } from '#runtime'
import type { Route } from './+types/media'

export function loader(args: Route.LoaderArgs) {
  const { id, name } = args.params
  return runtime(args).videos.media(id, name)
}
