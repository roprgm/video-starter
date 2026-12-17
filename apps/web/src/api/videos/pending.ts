import { runtime } from '#runtime'
import type { Route } from './+types/pending'

export async function action(args: Route.ActionArgs) {
  if (args.request.method !== 'DELETE') {
    return new Response(null, { status: 405 })
  }
  const result = await runtime(args).videos.remove(args.params.id, true)
  return Response.json(result)
}
