import type { Route } from './+types/admin'
import { requireAdmin } from '#server/admin.server.ts'
import { runtime } from '#runtime'

export const middleware: Route.MiddlewareFunction[] = [
  requireAdmin,
  async (args, next) => {
    const { request } = args
    const read = request.method === 'GET' || request.method === 'HEAD'
    const origin = runtime(args).origin ?? new URL(request.url).origin
    if (!read && request.headers.get('Origin') !== origin) {
      return Response.json({ error: 'Forbidden.' }, { status: 403 })
    }
    const response = await next()
    if (response.status === 500) {
      return Response.json({ error: 'Storage unavailable. Please try again.' }, { status: 503 })
    }
    return response
  },
]
