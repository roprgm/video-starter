import { problem } from './problem.ts'
import { visibilities, type Details } from '#video/shared/video.ts'
import type { Catalog, Current } from './catalog.ts'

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

export async function editVideo(
  catalog: Catalog,
  current: Current,
  fields: Details,
  expected?: string,
) {
  if (!expected) {
    throw problem(428, 'Send the ETag from the video details in If-Match.')
  }
  if (expected !== current.etag) {
    throw editConflict()
  }

  const updated = { ...current.video, ...fields }
  if (!(await catalog.write(updated, current.etag))) {
    throw editConflict()
  }
  return updated
}
