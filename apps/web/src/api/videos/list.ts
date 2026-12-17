import { runtime } from '#runtime'
import type { Route } from './+types/list'

export async function loader(args: Route.LoaderArgs) {
  return Response.json(await runtime(args).videos.list())
}
