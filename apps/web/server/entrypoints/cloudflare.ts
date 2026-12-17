import { RouterContextProvider, createRequestHandler } from 'react-router'
import * as build from 'virtual:react-router/server-build'
import { createVideos } from '@app/video/server'
import { runtimeContext } from '#server/runtime.server.ts'
import { s3Storage, type S3Env } from '#server/storage/s3.ts'

type Env = S3Env & { ENABLE_ADMIN?: string }
const handle = createRequestHandler(build, 'production')

function connect(env: Env) {
  const storage = s3Storage(env)
  return { storage, videos: createVideos(storage) }
}

let warm: ReturnType<typeof connect> | undefined

function videos(env: Env) {
  if (!warm?.storage.matches(env)) {
    warm = connect(env)
  }
  return warm.videos
}

export default {
  fetch(request: Request, env: Env) {
    const context = new RouterContextProvider()
    context.set(runtimeContext, { videos: videos(env), admin: env.ENABLE_ADMIN === 'true' })
    return handle(request, context)
  },
  scheduled(_event: unknown, env: Env) {
    return videos(env).cleanup()
  },
}
