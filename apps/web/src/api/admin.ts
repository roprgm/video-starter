import type { Route } from './+types/admin'
import { requireAdmin } from '#server/admin.server.ts'

export const middleware: Route.MiddlewareFunction[] = [
  requireAdmin,
  async ({ request }, next) => {
    const read = request.method === 'GET' || request.method === 'HEAD'
    if (!read && request.headers.get('Origin') !== new URL(request.url).origin) {
      return Response.json({ error: 'Forbidden.' }, { status: 403 })
    }
    const response = await next()
    if (response.status === 500) {
      return Response.json({ error: 'Storage unavailable. Please try again.' }, { status: 503 })
    }
    return response
  },
]
