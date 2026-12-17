import { isPreview } from '#video/shared/preview.ts'
import { objectLayer } from './media.ts'
import { problem } from './problem.ts'
import { profiles } from '#video/shared/profiles.ts'
import type { Publication } from '#video/shared/api.ts'
import type { Library, RecordData } from './catalog.ts'

function valid(body: Publication) {
  return (
    body != null &&
    Number.isInteger(body.layer) &&
    body.layer > 0 &&
    body.layer <= profiles.length &&
    Number.isSafeInteger(body.height) &&
    body.height > 0 &&
    // A single high-quality rendition is still the first HLS layer.
    body.height <= profiles[body.more ? body.layer - 1 : profiles.length - 1].height &&
    Number.isFinite(body.duration) &&
    body.duration > 0 &&
    Number.isSafeInteger(body.segments) &&
    body.segments > 0 &&
    body.segments <= 100000 &&
    Number.isSafeInteger(body.sheets) &&
    body.sheets > 0 &&
    body.sheets <= 10000 &&
    (body.preview === undefined || isPreview(body.preview)) &&
    typeof body.more === 'boolean' &&
    !(body.more && body.layer === profiles.length)
  )
}

function hasFiles(names: Set<string>, { layer, segments, sheets }: Publication) {
  const required = [
    'poster.jpg',
    'timeline.vtt',
    `master-${layer}.m3u8`,
    `playlist-${layer}.m3u8`,
    `init-${layer}.m4s`,
  ]
  if (!required.every(name => names.has(name))) {
    return false
  }
  for (let n = 1; n <= segments; n++) {
    if (!names.has(`segment-${layer}-${n}.m4s`)) {
      return false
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
  { storage, catalog, quota }: Library,
  video: RecordData,
  etag: string,
  body: Publication,
) {
  const release = () =>
    quota.release(
      video.id,
      name => !name.startsWith('cover-') && objectLayer(name) === body.layer,
    )
  if (video.heights.length >= body.layer) {
    await release()
    return video
  }
  if (video.pending !== body.layer) {
    throw problem(409, 'Upload no longer active.')
  }
  const prefix = `${video.id}/`
  const objects = await storage.list(prefix)
  const names = new Set<string>()
  let bytes = video.thumbnail?.size ?? 0
  for (const { key, size } of objects) {
    if (size > 0 && !key.slice(prefix.length).startsWith('cover-')) {
      names.add(key.slice(prefix.length))
      bytes += size
    }
  }
  if (!hasFiles(names, body)) {
    throw problem(409, 'Upload is incomplete.')
  }
  const updated: RecordData = {
    ...video,
    bytes,
    duration: body.duration,
    preview: video.preview ?? body.preview,
    heights: [...video.heights, body.height],
    pending: body.more ? body.layer + 1 : undefined,
  }
  if (!(await catalog.write(updated, etag))) {
    throw problem(409, 'Metadata changed. Retrying.')
  }
  await release()
  return updated
}
