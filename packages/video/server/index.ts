import type { Removal } from '#video/shared/api.ts'
import { problem } from './problem.ts'
import { Catalog } from './catalog.ts'
import { cleanup, discard } from './cleanup.ts'
import { createVideo, editVideo, videoDetails } from './details.ts'
import { localUpload, serveMedia, uploadTarget } from './media.ts'
import { publication, publish } from './publish.ts'
import type { Storage } from './storage.ts'

export type { Storage, StoredObject } from './storage.ts'

async function body(request: Request) {
  try {
    return await request.json()
  } catch {
    throw problem(400, 'Invalid request.')
  }
}

function notFound() {
  return problem(404, 'Video not found.')
}

async function currentVideo(catalog: Catalog, id: string) {
  const current = await catalog.read(id)
  if (!current || current.video.deleted) {
    throw notFound()
  }
  return current
}

async function playable(catalog: Catalog, id: string, admin: boolean) {
  const current = await currentVideo(catalog, id)
  if (!admin && current.video.visibility === 'private') {
    throw problem(403, 'This video is private.')
  }
  if (!current.video.heights.length) {
    throw notFound()
  }
  return current
}

export function createVideos(storage: Storage) {
  const catalog = new Catalog(storage)
  const library = { storage, catalog }

  return {
    async list(admin = false) {
      return (await catalog.list()).filter(
        video =>
          !video.deleted && video.heights.length && (admin || video.visibility === 'public'),
      )
    },

    async get(id: string, admin = false) {
      const current = await playable(catalog, id, admin)
      return current.video
    },

    async media(id: string, name: string, admin = false) {
      const { video } = await playable(catalog, id, admin)
      return serveMedia(storage, video, name)
    },

    editor(id: string) {
      return playable(catalog, id, true)
    },

    async create(request: Request) {
      return createVideo(catalog, videoDetails(await body(request)))
    },

    async edit(id: string, request: Request) {
      const current = await playable(catalog, id, true)
      const fields = videoDetails(await body(request))
      return editVideo(catalog, current, fields, request.headers.get('If-Match') ?? undefined)
    },

    async remove(id: string, keepPublished = false): Promise<Removal> {
      const current = await catalog.read(id)
      if (!current) {
        return { deleted: true } as const
      }
      return discard(library, current, keepPublished)
    },

    async sign(id: string, request: Request) {
      const { video } = await currentVideo(catalog, id)
      return uploadTarget(storage, video, await body(request), request.url)
    },

    async upload(id: string, name: string, request: Request) {
      const { video } = await currentVideo(catalog, id)
      return localUpload(request, storage, video, name)
    },

    async complete(id: string, request: Request) {
      const { video, etag } = await currentVideo(catalog, id)
      return publish(library, video, etag, publication(await body(request)))
    },

    cleanup: () => cleanup(library),
  }
}

export type Videos = ReturnType<typeof createVideos>
