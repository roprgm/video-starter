import { isPreview } from '#video/shared/preview.ts'
import { finishPublication } from './cleanup.ts'
import { problem } from './problem.ts'
import { profiles } from '#video/shared/profiles.ts'
import type { Publication } from '#video/shared/api.ts'
import type { Library, RecordData } from './catalog.ts'

function valid(body: Publication) {
  if (
    !Array.isArray(body?.heights) ||
    !body.heights.length ||
    body.heights.length > profiles.length ||
    !Array.isArray(body.segments)
  ) {
    return false
  }
  const { heights, segments } = body
  const start = profiles.length - heights.length
  return (
    heights.every(
      (height, i) =>
        Number.isSafeInteger(height) &&
        height > (heights[i - 1] ?? 0) &&
        height <= profiles[start + i].height,
    ) &&
    Number.isFinite(body.duration) &&
    body.duration > 0 &&
    segments.length > 0 &&
    segments.length <= profiles.length + 1 &&
    segments.every(count => Number.isSafeInteger(count) && count > 0 && count <= 100000) &&
    Number.isSafeInteger(body.sheets) &&
    body.sheets > 0 &&
    body.sheets <= 10000 &&
    (body.preview === undefined || isPreview(body.preview))
  )
}

function hasFiles(names: Set<string>, { heights, segments, sheets }: Publication, offset: number) {
  const required = ['poster.jpg', 'timeline.vtt', `master-${heights.length}.m3u8`]
  if (!required.every(name => names.has(name))) {
    return false
  }
  for (const [index, count] of segments.entries()) {
    const playlist = offset + index + 1
    if (!names.has(`playlist-${playlist}.m3u8`) || !names.has(`init-${playlist}.m4s`)) {
      return false
    }
    for (let n = 1; n <= count; n++) {
      if (!names.has(`segment-${playlist}-${n}.m4s`)) {
        return false
      }
    }
  }
  for (let n = 0; n < sheets; n++) {
    if (!names.has(`sheet-${n}.jpg`)) {
      return false
    }
  }
  return true
}

export function publication(body: Publication) {
  if (!valid(body)) {
    throw problem(400, 'Invalid stream metadata.')
  }
  return body
}

export async function publish(
  library: Library,
  video: RecordData,
  etag: string,
  body: Publication,
) {
  const { storage, catalog } = library
  if (!video.pending) {
    return finishPublication(library, video)
  }
  const offset = video.heights.length
  const remaining = body.heights.length - offset
  const playlists = body.segments.length
  // Multiple variants can share one separate audio playlist.
  const maxPlaylists = remaining > 1 ? remaining + 1 : remaining
  if (
    remaining < 1 ||
    video.heights.some((height, i) => height !== body.heights[i]) ||
    playlists < remaining ||
    playlists > maxPlaylists
  ) {
    throw problem(400, 'Invalid playlist count or resolutions.')
  }
  const prefix = `${video.id}/`
  const objects = await storage.list(prefix)
  const names = new Set<string>()
  const obsolete: string[] = []
  let obsoleteBytes = 0
  let bytes = video.thumbnail?.size ?? 0
  for (const { key, size } of objects) {
    const name = key.slice(prefix.length)
    if (!size || name.startsWith('cover-')) {
      continue
    }
    bytes += size
    // A resumed, unpublished first pass may have left a muxed 480p master and longer tail.
    if (!offset && remaining > 1) {
      const segment = /^segment-1-(\d+)\.m4s$/.exec(name)
      if (name === 'master-1.m3u8' || (segment && Number(segment[1]) > body.segments[0])) {
        obsolete.push(name)
        obsoleteBytes += size
        continue
      }
    }
    names.add(name)
  }
  if (!hasFiles(names, body, offset)) {
    throw problem(409, 'Upload is incomplete.')
  }
  const updated: RecordData = {
    ...video,
    bytes,
    duration: body.duration,
    preview: video.preview ?? body.preview,
    heights: body.heights,
    playlists: offset + playlists,
    pending: undefined,
  }
  if (obsolete.length) {
    updated.obsolete = { names: obsolete, bytes: obsoleteBytes }
  }
  if (!(await catalog.write(updated, etag))) {
    throw problem(409, 'Metadata changed. Retrying.')
  }
  return finishPublication(library, updated)
}
