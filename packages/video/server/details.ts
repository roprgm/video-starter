import { problem } from './problem.ts'
import { visibilities, type Details, type VideoEdit } from '#video/shared/video.ts'
import type { Catalog, Current, Library } from './catalog.ts'

function editConflict() {
  return problem(
    412,
    'This video changed since you opened it. Reload the latest version before saving.',
  )
}

export function videoDetails(body: Details): Details {
  if (
    typeof body?.title !== 'string' ||
    !body.title.trim() ||
    body.title.length > 150 ||
    typeof body.description !== 'string' ||
    body.description.length > 5000 ||
    !visibilities.includes(body.visibility)
  ) {
    throw problem(400, 'Check the title, description and visibility.')
  }
  return {
    title: body.title.trim(),
    description: body.description.trim(),
    visibility: body.visibility,
  }
}

export async function createVideo(catalog: Catalog, fields: Details) {
  const id = crypto.randomUUID()
  const created = await catalog.write({
    ...fields,
    id,
    created: Date.now(),
    pending: 1,
    bytes: 0,
    duration: 0,
    heights: [],
  })
  if (!created) {
    throw problem(409, 'Could not reserve a video ID. Please try again.')
  }
  return { id }
}

function decodeThumbnail(value: string) {
  const prefix = 'data:image/jpeg;base64,'
  if (typeof value !== 'string' || value.length > 700000 || !value.startsWith(prefix)) {
    throw problem(400, 'Expected a JPEG thumbnail under 512 KB.')
  }
  try {
    const data = atob(value.slice(prefix.length))
    if (
      data.startsWith('\xff\xd8\xff') &&
      data.endsWith('\xff\xd9') &&
      data.length <= 512 * 1024
    ) {
      return Uint8Array.from(data, char => char.charCodeAt(0))
    }
  } catch {
    // Invalid base64.
  }
  throw problem(400, 'Invalid JPEG thumbnail.')
}

export async function editVideo(
  { storage, catalog, quota }: Library,
  current: Current,
  body: VideoEdit,
  expected?: string,
) {
  if (!expected) {
    throw problem(428, 'Send the ETag from the video details in If-Match.')
  }
  if (expected !== current.etag) {
    throw editConflict()
  }

  const updated = { ...current.video, ...videoDetails(body) }
  const { id, thumbnail: previous } = updated
  const changed = body.thumbnail !== undefined
  let staged: string | undefined
  try {
    if (changed) {
      updated.bytes -= previous?.size ?? 0
      updated.thumbnail = undefined
      if (body.thumbnail != null) {
        const data = decodeThumbnail(body.thumbnail)
        staged = `cover-${crypto.randomUUID()}.jpg`
        const extra = Math.max(0, data.byteLength - (previous?.size ?? 0))
        await quota.reserve(id, staged, extra)
        await storage.putImage(`${id}/${staged}`, data)
        updated.thumbnail = { name: staged, size: data.byteLength }
        updated.bytes += data.byteLength
      }
    }
    if (!(await catalog.write(updated, current.etag))) {
      if (staged) {
        await storage.remove([`${id}/${staged}`])
      }
      throw editConflict()
    }
    if (changed && previous) {
      await storage.remove([`${id}/${previous.name}`])
    }
    return updated
  } finally {
    if (staged) {
      await quota.release(id, name => name === staged)
    }
  }
}
