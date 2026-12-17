import { runtime } from '#runtime'
import type { Route } from './+types/sign'

export async function action(args: Route.ActionArgs) {
  if (args.request.method !== 'POST') {
    return new Response(null, { status: 405 })
  }
  const result = await runtime(args).videos.sign(args.params.id, args.request)
  return Response.json(result)
}
