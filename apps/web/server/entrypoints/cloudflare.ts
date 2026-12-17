import { RouterContextProvider, createRequestHandler } from 'react-router'
import * as build from 'virtual:react-router/server-build'
import { createVideos, type Videos } from '@app/video/server'
import { runtimeContext } from '#server/runtime.server.ts'
import { workerStorage, type StorageEnv } from '#server/storage/worker.ts'

type Env = StorageEnv & { ENABLE_ADMIN?: string; STORAGE_LIMIT_BYTES?: string }
const handle = createRequestHandler(build, 'production')
const services = new WeakMap<Env, Videos>()

function videos(env: Env) {
  let service = services.get(env)
  if (!service) {
    service = createVideos(workerStorage(env), env.STORAGE_LIMIT_BYTES)
    services.set(env, service)
  }
  return service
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
