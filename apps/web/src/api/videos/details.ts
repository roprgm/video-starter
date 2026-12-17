import { runtime } from '#runtime'
import type { Route } from './+types/details'

export async function loader(args: Route.LoaderArgs) {
  const video = await runtime(args).videos.get(args.params.id)
  return Response.json(video)
}
