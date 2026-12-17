import { runtime } from '#runtime'
import type { Route } from './+types/edit'

export async function loader(args: Route.LoaderArgs) {
  const { video, etag } = await runtime(args).videos.editor(args.params.id)
  return Response.json(video, { headers: { ETag: etag } })
}

export async function action(args: Route.ActionArgs) {
  const { videos } = runtime(args)
  const { id } = args.params
  switch (args.request.method) {
    case 'PATCH':
      return Response.json(await videos.edit(id, args.request))
    case 'DELETE':
      return Response.json(await videos.remove(id))
    default:
      return new Response(null, { status: 405 })
  }
}
