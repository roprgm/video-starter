import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadEnv } from 'vite'
import type { LoaderFunctionArgs } from 'react-router'
import { createVideos } from '@app/video/server'
import { fileStorage } from '#server/storage/filesystem.ts'
import { hasS3Settings, s3Storage } from '#server/storage/s3.ts'
import type { Runtime } from '#server/runtime.server.ts'

function connect() {
  const mode = import.meta.env.MODE
  const test = mode === 'test' || process.env.NODE_ENV === 'test'
  const env = test || mode === 'offline' ? {} : loadEnv(mode, process.cwd(), 'S3_')
  const limit = test ? undefined : loadEnv(mode, process.cwd(), 'STORAGE_').STORAGE_LIMIT_BYTES
  if (hasS3Settings(env)) {
    console.info('Video storage:', env.S3_BUCKET)
    return createVideos(s3Storage(env), limit)
  }

  const root = test ? mkdtempSync(join(tmpdir(), 'video-test-')) : '.video-starter'
  const videos = createVideos(fileStorage(root), limit)
  console.info('Video storage:', root)

  function sweep() {
    void videos.cleanup().catch(() => console.error('Local video cleanup failed.'))
  }
  sweep()
  const timer = setInterval(sweep, 3600_000)
  timer.unref()
  import.meta.hot?.dispose(() => clearInterval(timer))
  if (test) {
    process.once('exit', () => rmSync(root, { recursive: true, force: true }))
  }
  return videos
}

let local: Runtime | undefined

export function runtime({ request }: LoaderFunctionArgs) {
  const { hostname } = new URL(request.url)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    throw new Response('Use localhost for development.', { status: 403 })
  }
  local ??= { videos: connect(), admin: true }
  return local
}
