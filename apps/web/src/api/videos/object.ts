import { runtime } from '#runtime'
import type { Route } from './+types/object'

export function loader(args: Route.LoaderArgs) {
  const { id, name } = args.params
  return runtime(args).videos.media(id, name, true)
}

export function action(args: Route.ActionArgs) {
  if (args.request.method !== 'PUT') {
    return new Response(null, { status: 405 })
  }
  const { id, name } = args.params
  return runtime(args).videos.upload(id, name, args.request)
}
