import type { UploadTarget } from '#video/shared/api.ts'
import { problem } from './problem.ts'
import type { RecordData } from './catalog.ts'
import type { Storage } from './storage.ts'

export function mediaType(name: string) {
  if (name === 'poster.jpg' || /^sheet-\d{1,5}\.jpg$/.test(name)) {
    return 'image/jpeg'
  }
  if (name === 'timeline.vtt') {
    return 'text/vtt'
  }
  if (/^(master|playlist)-[1-9]\.m3u8$/.test(name)) {
    return 'application/vnd.apple.mpegurl'
  }
  if (/^(init-[1-9]|segment-[1-9]-[1-9]\d{0,6})\.m4s$/.test(name)) {
    return 'video/mp4'
  }
  return null
}

export function objectLayer(name: string) {
  const match = /^(?:playlist|master|init|segment)-(\d+)[.-]/.exec(name)
  return match ? Number(match[1]) : 1
}

export async function uploadTarget(
  storage: Storage,
  video: RecordData,
  body: { name?: unknown },
  url: string,
): Promise<UploadTarget> {
  const name = typeof body?.name === 'string' ? body.name : ''
  const type = mediaType(name)
  if (!type || objectLayer(name) !== video.pending) {
    throw problem(400, 'Invalid object name or upload state.')
  }
  const target =
    'sign' in storage
      ? await storage.sign(`${video.id}/${name}`, 'PUT', type)
      : new URL(name, url).pathname
  return { url: target, type }
}

export async function localUpload(
  request: Request,
  storage: Storage,
  video: RecordData,
  name: string,
) {
  const type = mediaType(name)
  if (!('upload' in storage)) {
    throw problem(404, 'Not found.')
  }
  if (
    !type ||
    !request.body ||
    objectLayer(name) !== video.pending ||
    request.headers.get('Content-Type') !== type
  ) {
    throw problem(400, 'Unexpected upload.')
  }
  await storage.upload(`${video.id}/${name}`, request.body)
  return new Response(null, { status: 204 })
}

export async function serveMedia(storage: Storage, video: RecordData, name: string) {
  if (name === 'master.m3u8') {
    name = `master-${video.heights.length}.m3u8`
  }
  const type = mediaType(name)
  if (!type || objectLayer(name) > video.heights.length) {
    return new Response(null, { status: 404 })
  }
  const key = `${video.id}/${name}`
  // Keep relative playlist and thumbnail references on the API origin.
  // Sign each binary only when requested, even after a long pause or seek.
  if ('sign' in storage && (type === 'video/mp4' || type === 'image/jpeg')) {
    const url = await storage.sign(key, 'GET', type)
    return new Response(null, {
      status: 307,
      headers: { Location: url },
    })
  }
  const object = await storage.get(key)
  if (!object) {
    return new Response(null, { status: 404 })
  }
  object.headers.set('Content-Type', type)
  object.headers.set('X-Content-Type-Options', 'nosniff')
  return object
}
