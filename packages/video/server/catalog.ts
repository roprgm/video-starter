import type { Quota } from './quota.ts'
import type { Video } from '#video/shared/video.ts'
import type { Storage } from './storage.ts'

export type RecordData = Video & {
  deleted?: boolean
  cleanupAfter?: number
  playlists?: number
  obsolete?: { names: string[]; bytes: number }
}
export type Current = { video: RecordData; etag: string }
export type Library = { storage: Storage; catalog: Catalog; quota: Quota }

const prefix = 'catalog/'
const cacheLimit = 1024

export class Catalog {
  private cache = new Map<string, Current>()

  private storage: Storage

  constructor(storage: Storage) {
    this.storage = storage
  }

  async read(id: string): Promise<Current | undefined> {
    if (!/^[\w-]+$/.test(id)) {
      return
    }
    const object = await this.storage.get(`${prefix}${id}.json`)
    if (!object) {
      return
    }
    const video = (await object.json()) as RecordData
    const etag = object.headers.get('etag')
    if (!etag || video.id !== id) {
      throw new Error('Invalid catalog record.')
    }
    return { video, etag }
  }

  write(video: RecordData, etag?: string) {
    return this.storage.putJson(`${prefix}${video.id}.json`, JSON.stringify(video), etag)
  }

  private async summary(id: string, etag: string) {
    const cached = this.cache.get(id)
    if (cached?.etag === etag) {
      return cached
    }
    const current = await this.read(id)
    if (current) {
      return { video: { ...current.video, description: '' }, etag: current.etag }
    }
  }

  async list(onError?: (id: string) => void) {
    const videos: RecordData[] = []
    const next = new Map<string, Current>()
    // S3 listings include ETags, so only fetch new or changed records.
    const objects = await this.storage.list(prefix)
    for (let i = 0; i < objects.length; i += 6) {
      await Promise.all(
        objects.slice(i, i + 6).map(async ({ key, etag }) => {
          const match = /^catalog\/([\w-]+)\.json$/.exec(key)
          if (!match) {
            return
          }
          const id = match[1]
          try {
            const current = await this.summary(id, etag)
            if (!current) {
              return
            }
            videos.push(current.video)
            if (next.size < cacheLimit) {
              next.set(id, current)
            }
          } catch (reason) {
            if (!onError) {
              throw reason
            }
            onError(id)
          }
        }),
      )
    }
    this.cache = next
    return videos
  }

  async forget(id: string) {
    await this.storage.remove([`${prefix}${id}.json`])
    this.cache.delete(id)
  }
}
