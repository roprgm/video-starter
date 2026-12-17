import type { Route } from './+types/headers'

export const middleware: Route.MiddlewareFunction[] = [
  async ({ params, request }, next) => {
    const response = await next()
    const name = params.name
    if (
      request.method === 'GET' &&
      response.status === 200 &&
      response.headers.get('Content-Type') === 'image/jpeg' &&
      (name === 'poster.jpg' || name?.startsWith('cover-'))
    ) {
      response.headers.set('Cache-Control', 'private, max-age=300, immutable')
      response.headers.append('Vary', 'Cookie, Authorization')
      return response
    }
    response.headers.set('Cache-Control', 'private, no-store')
    return response
  },
]
