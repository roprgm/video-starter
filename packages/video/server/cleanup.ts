import { problem } from './problem.ts'
import type { Current, Library, RecordData } from './catalog.ts'
import { mediaType, playlistNumber } from './media.ts'
import type { Storage } from './storage.ts'

const abandonAfter = 24 * 3600_000
// Signed PUTs last five minutes. Allow time for transfers already in flight.
const uploadGrace = 10 * 60_000

async function removeObjects(storage: Storage, video: RecordData) {
  const prefix = `${video.id}/`
  const keep = video.deleted ? 0 : (video.playlists ?? video.heights.length)
  const objects = await storage.list(prefix)
  const keys = objects
    .map(object => object.key)
    .filter(key => {
      const name = key.slice(prefix.length)
      return key.startsWith(prefix) && mediaType(name) && playlistNumber(name) > keep
    })
  if (keys.length) {
    await storage.remove(keys)
  }
}

export async function finishPublication({ storage, catalog, quota }: Library, video: RecordData) {
  await quota.release(video.id, name => !name.startsWith('cover-'))
  if (!video.obsolete) {
    return video
  }
  await storage.remove(video.obsolete.names.map(name => `${video.id}/${name}`))

  // A concurrent edit may have changed the thumbnail and byte count during removal.
  const current = await catalog.read(video.id)
  if (!current || current.video.deleted) {
    throw problem(404, 'Video not found.')
  }
  const { obsolete, ...updated } = current.video
  if (obsolete) {
    updated.bytes -= obsolete.bytes
    if (!(await catalog.write(updated, current.etag))) {
      throw problem(409, 'Metadata changed. Retrying.')
    }
  }
  return updated
}

export async function discard(
  { storage, catalog, quota }: Library,
  { video, etag }: Current,
  stopOnly: boolean,
) {
  if (!video.deleted && (!stopOnly || video.pending)) {
    const deleted = !stopOnly || !video.heights.length
    const cleanupAfter = Date.now() + uploadGrace
    video = { ...video, deleted, pending: undefined, cleanupAfter }
    if (!(await catalog.write(video, etag))) {
      throw problem(409, 'Video changed. Please try again.')
    }
  }
  if (video.cleanupAfter) {
    await removeObjects(storage, video)
    await quota.release(video.id, () => true)
  }
  if (video.deleted) {
    return { deleted: true } as const
  }
  return { stopped: true, video } as const
}

function needsCleanup(video: RecordData, expired: number) {
  const abandoned = video.pending !== undefined && video.created <= expired
  return video.cleanupAfter !== undefined || video.deleted || !!video.obsolete || abandoned
}

async function sweep(library: Library, id: string, expired: number) {
  const { storage, catalog, quota } = library
  const current = await catalog.read(id)
  if (!current || !needsCleanup(current.video, expired)) {
    return
  }
  const { video, etag } = current
  if (video.pending) {
    await discard(library, current, true)
    return
  }
  if (video.obsolete && !video.deleted) {
    await finishPublication(library, video)
    return
  }
  const started = Date.now()
  await removeObjects(storage, video)
  await quota.release(id, () => true)
  if (video.cleanupAfter && video.cleanupAfter > started) {
    return
  }
  if (video.deleted) {
    // Deleted IDs are never reused and their records cannot be edited or republished.
    await catalog.forget(id)
  } else {
    await catalog.write({ ...video, cleanupAfter: undefined }, etag)
  }
}

function reportFailure(id: string) {
  console.error('Video cleanup failed. Will retry on the next sweep.', id)
}

export async function cleanup(library: Library) {
  const expired = Date.now() - abandonAfter
  for (const summary of await library.catalog.list(reportFailure)) {
    if (needsCleanup(summary, expired)) {
      try {
        await sweep(library, summary.id, expired)
      } catch {
        reportFailure(summary.id)
      }
    }
  }
}
