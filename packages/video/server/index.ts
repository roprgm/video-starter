import { storageQuota } from './quota.ts'
import type { Removal } from '#video/shared/api.ts'
import { problem } from './problem.ts'
import { Catalog } from './catalog.ts'
import { cleanup, discard } from './cleanup.ts'
import { createVideo, editVideo, videoDetails } from './details.ts'
import { localUpload, serveMedia, uploadTarget } from './media.ts'
import { changePlaylist, listPlaylists } from './playlists.ts'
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

export function createVideos(storage: Storage, limit?: string) {
  const catalog = new Catalog(storage)
  const quota = storageQuota(storage, catalog, limit)
  const library = { storage, catalog, quota }

  async function list(admin = false) {
    return (await catalog.list()).filter(
      video =>
        !video.deleted && video.heights.length && (admin || video.visibility === 'public'),
    )
  }

  return {
    usage: quota.status,
    capacity: quota.capacity,

    list,
    playlists: () => listPlaylists(storage),

    async changePlaylist(request: Request) {
      const change = await body(request)
      return changePlaylist(storage, () => list(true), change)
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
      return editVideo(
        library,
        current,
        await body(request),
        request.headers.get('If-Match') ?? undefined,
      )
    },

    async remove(id: string, keepPublished = false): Promise<Removal> {
      const current = await catalog.read(id)
      if (!current) {
        return { deleted: true } as const
      }
      return discard(library, current, keepPublished)
    },

    async pending(id: string) {
      const { video } = await currentVideo(catalog, id)
      if (!video.pending) {
        return { video, master: '', objects: {} }
      }
      const prefix = `${id}/`
      const objects = await storage.list(prefix)
      let master = ''
      if (video.heights.length) {
        const previous = await storage.get(`${prefix}master-${video.heights.length}.m3u8`)
        if (!previous) {
          throw problem(409, 'Published playlist missing.')
        }
        master = await previous.text()
      }
      return {
        video,
        master,
        objects: Object.fromEntries(
          objects.map(({ key, size }) => [key.slice(prefix.length), size]),
        ),
      }
    },

    async sign(id: string, request: Request) {
      const { video } = await currentVideo(catalog, id)
      return uploadTarget(library, video, await body(request), request.url)
    },

    async upload(id: string, name: string, request: Request) {
      const { video } = await currentVideo(catalog, id)
      return localUpload(request, library, video, name)
    },

    async complete(id: string, request: Request) {
      const { video, etag } = await currentVideo(catalog, id)
      return publish(library, video, etag, publication(await body(request)))
    },

    cleanup: () => cleanup(library),
  }
}

export type Videos = ReturnType<typeof createVideos>
