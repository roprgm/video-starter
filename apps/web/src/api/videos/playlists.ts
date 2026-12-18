import { runtime } from '#runtime'
import type { Route } from './+types/playlists'

export async function action(args: Route.ActionArgs) {
  if (args.request.method !== 'PATCH') {
    return new Response(null, { status: 405 })
  }
  return Response.json(await runtime(args).videos.changePlaylist(args.request))
}
