import type { UploadTarget } from '#video/shared/api.ts'
import { problem } from './problem.ts'
import type { Library, RecordData } from './catalog.ts'
import type { Storage } from './storage.ts'

function isPoster(name: string) {
  return name === 'poster.jpg' || /^cover-[a-f0-9-]{36}\.jpg$/.test(name)
}

export function mediaType(name: string) {
  if (isPoster(name) || /^sheet-\d{1,5}\.jpg$/.test(name)) {
    return 'image/jpeg'
  }
  if (name === 'timeline.vtt') {
    return 'text/vtt'
  }
  if (/^(master-[12]|playlist-[123])\.m3u8$/.test(name)) {
    return 'application/vnd.apple.mpegurl'
  }
  if (/^(init-[123]|segment-[123]-[1-9]\d{0,6})\.m4s$/.test(name)) {
    return 'video/mp4'
  }
  return null
}

export function playlistNumber(name: string) {
  const match = /^(?:playlist|master|init|segment)-(\d+)[.-]/.exec(name)
  return match ? Number(match[1]) : 1
}

export function acceptsUpload(video: RecordData, name: string) {
  // A legacy upload with a published 480p track may only write the second variant.
  return video.pending === 1 || video.pending === playlistNumber(name)
}

export async function uploadTarget(
  { storage, quota }: Library,
  video: RecordData,
  body: { name?: unknown; size?: number },
  url: string,
): Promise<UploadTarget> {
  const name = typeof body?.name === 'string' ? body.name : ''
  const type = mediaType(name)
  if (!type || name.startsWith('cover-') || !acceptsUpload(video, name)) {
    throw problem(400, 'Invalid object name or upload state.')
  }
  const size = body.size
  if (!size || !Number.isSafeInteger(size) || size < 1) {
    throw problem(400, 'Invalid upload size.')
  }
  await quota.reserve(video.id, name, size)
  const target =
    'sign' in storage
      ? await storage.sign(`${video.id}/${name}`, 'PUT', type, size)
      : new URL(name, url).pathname
  return { url: target, type }
}

export async function localUpload(
  request: Request,
  { storage, quota }: Library,
  video: RecordData,
  name: string,
) {
  const type = mediaType(name)
  if (!('upload' in storage)) {
    throw problem(404, 'Not found.')
  }
  if (
    !type ||
    name.startsWith('cover-') ||
    !request.body ||
    !acceptsUpload(video, name) ||
    request.headers.get('Content-Type') !== type
  ) {
    throw problem(400, 'Unexpected upload.')
  }
  const size = Number(request.headers.get('Content-Length'))
  if (!Number.isSafeInteger(size) || size < 1) {
    throw problem(400, 'Missing upload size.')
  }
  await quota.reserve(video.id, name, size)
  await storage.upload(`${video.id}/${name}`, request.body)
  return new Response(null, { status: 204 })
}

export async function serveMedia(storage: Storage, video: RecordData, name: string) {
  if (name.startsWith('cover-') && name !== video.thumbnail?.name) {
    return new Response(null, { status: 404 })
  }
  if (name === 'master.m3u8') {
    name = `master-${video.heights.length}.m3u8`
  }
  const type = mediaType(name)
  if (!type || playlistNumber(name) > (video.playlists ?? video.heights.length)) {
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
  if (isPoster(name) && object.status === 200) {
    object.headers.set('Cache-Control', 'private, max-age=300, immutable')
    object.headers.append('Vary', 'Cookie, Authorization')
  }
  return object
}
