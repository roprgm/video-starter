import { runtime } from '#runtime'
import type { Route } from './+types/complete'

export async function action(args: Route.ActionArgs) {
  if (args.request.method !== 'POST') {
    return new Response(null, { status: 405 })
  }
  const result = await runtime(args).videos.complete(args.params.id, args.request)
  return Response.json(result)
}
