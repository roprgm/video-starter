import type { Route } from './+types/headers'

export const middleware: Route.MiddlewareFunction[] = [
  async (_, next) => {
    const response = await next()
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  },
]
