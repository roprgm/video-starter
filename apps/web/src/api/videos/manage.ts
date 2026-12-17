import { runtime } from '#runtime'
import type { Route } from './+types/manage'

export async function loader(args: Route.LoaderArgs) {
  const videos = await runtime(args).videos.list(true)
  return Response.json(videos)
}

export async function action(args: Route.ActionArgs) {
  if (args.request.method !== 'POST') {
    return new Response(null, { status: 405 })
  }
  return Response.json(await runtime(args).videos.create(args.request), { status: 201 })
}
