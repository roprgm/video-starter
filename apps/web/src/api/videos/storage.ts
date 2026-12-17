import { runtime } from '#runtime'
import type { Route } from './+types/storage'

export async function loader(args: Route.LoaderArgs) {
  return Response.json((await runtime(args).videos.usage()) ?? null)
}
