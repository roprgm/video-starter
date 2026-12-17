import type { Catalog } from './catalog.ts'
import { objectLayer } from './media.ts'
import { problem } from './problem.ts'
import type { Storage } from './storage.ts'

type Reservations = Record<string, Record<string, number>>
const key = 'usage/reservations.json'

function limit(value?: string) {
  if (!value) {
    return
  }
  const bytes = Number(value)
  if (!Number.isSafeInteger(bytes) || bytes <= 0) {
    throw new Error('STORAGE_LIMIT_BYTES must be a positive integer.')
  }
  return bytes
}

// Reserve before signing. Conditional writes serialize competing tabs and Worker instances.
export function storageQuota(storage: Storage, catalog: Catalog, setting?: string) {
  const capacity = limit(setting)

  async function read() {
    const object = await storage.get(key)
    const reserved: Reservations = object ? await object.json() : {}
    return { reserved, etag: object?.headers.get('etag') ?? undefined }
  }

  async function usage(reserved: Reservations) {
    let used = 0
    for (const video of await catalog.list()) {
      if (!video.deleted) {
        used += video.bytes
        for (const [name, size] of Object.entries(reserved[video.id] ?? {})) {
          // A publication can commit before its reservation is released.
          const pending = name.startsWith('cover-')
            ? video.thumbnail?.name !== name
            : video.pending === objectLayer(name)
          if (pending) {
            used += size
          }
        }
      }
    }
    return used
  }

  async function change(edit: (reserved: Reservations) => boolean, check: boolean) {
    if (!capacity) {
      return
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const { reserved, etag } = await read()
      if (!edit(reserved)) {
        return
      }
      if (check && (await usage(reserved)) > capacity) {
        throw problem(413, 'Storage limit reached. Free space and retry.')
      }
      if (await storage.putJson(key, JSON.stringify(reserved), etag)) {
        return
      }
    }
    throw problem(409, 'Storage usage changed. Please retry.')
  }

  return {
    capacity,
    async status() {
      if (capacity) {
        return { capacity, used: await usage((await read()).reserved) }
      }
    },
    reserve(id: string, name: string, size: number) {
      return change(reserved => {
        const files = (reserved[id] ??= {})
        if (files[name] >= size) {
          return false
        }
        files[name] = size
        return true
      }, true)
    },
    release(id: string, matches: (name: string) => boolean) {
      return change(reserved => {
        const files = reserved[id]
        if (!files) {
          return false
        }
        for (const name of Object.keys(files)) {
          if (matches(name)) {
            delete files[name]
          }
        }
        if (!Object.keys(files).length) {
          delete reserved[id]
        }
        return true
      }, false)
    },
  }
}

export type Quota = ReturnType<typeof storageQuota>
