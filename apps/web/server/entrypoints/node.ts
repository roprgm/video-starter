import { createVideos } from '@app/video/server'
import { s3Storage } from '#server/storage/s3.ts'
import type { Runtime } from '#server/runtime.server.ts'

const videos = createVideos(s3Storage(process.env), process.env.STORAGE_LIMIT_BYTES)
const service: Runtime = {
  videos,
  admin: process.env.ENABLE_ADMIN === 'true',
  origin: process.env.APP_ORIGIN,
}

function cleanup() {
  void videos.cleanup().catch(error => console.error('Video cleanup failed.', error))
}

setInterval(cleanup, 3600_000).unref()

export function runtime() {
  return service
}
