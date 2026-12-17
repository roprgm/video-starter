import { renameSync, statSync, type BigIntStats } from 'node:fs'
import { mkdir, open, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { Storage } from '@app/video/server'

function version(info: BigIntStats) {
  return `"${info.ino}-${info.mtimeNs}"`
}

function missing(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

export function fileStorage(root: string): Storage {
  function path(key: string) {
    if (!/^[\w-]+\/(?:[\w-]+\.[\w]+)?$/.test(key)) {
      throw new Error('Invalid storage key.')
    }
    return join(root, key)
  }

  async function stage(key: string, save: (temp: string, target: string) => Promise<boolean>) {
    const target = path(key)
    await mkdir(join(root, key.split('/')[0]), { recursive: true })
    const temp = join(root, crypto.randomUUID() + '.tmp')
    try {
      return await save(temp, target)
    } finally {
      await rm(temp, { force: true })
    }
  }

  return {
    async get(key) {
      try {
        const file = await open(path(key))
        const info = await file.stat({ bigint: true })
        const stream = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>
        return new Response(stream, {
          headers: { ETag: version(info), 'Content-Length': String(info.size) },
        })
      } catch (error) {
        if (missing(error)) {
          return undefined
        }
        throw error
      }
    },
    async putImage(key, data) {
      await stage(key, async (temp, target) => {
        await writeFile(temp, data)
        await rename(temp, target)
        return true
      })
    },
    async putJson(key, value, etag) {
      return stage(key, async (temp, target) => {
        await writeFile(temp, value)
        // Keep the version check and commit together in the single local server.
        const current = statSync(target, { bigint: true, throwIfNoEntry: false })
        if ((current && version(current)) !== etag) {
          return false
        }
        renameSync(temp, target)
        return true
      })
    },
    async upload(key, body) {
      await stage(key, async (temp, target) => {
        const file = await open(temp, 'wx')
        await pipeline(body, file.createWriteStream())
        await rename(temp, target)
        return true
      })
    },
    async list(prefix) {
      const folder = path(prefix)
      let names: string[]
      try {
        names = await readdir(folder)
      } catch (error) {
        if (missing(error)) {
          return []
        }
        throw error
      }
      const objects = await Promise.all(
        names.map(async name => {
          const key = prefix + name
          try {
            const info = await stat(path(key), { bigint: true })
            return { key, size: Number(info.size), etag: version(info) }
          } catch (error) {
            if (!missing(error)) {
              throw error
            }
          }
        }),
      )
      return objects.filter(object => object !== undefined)
    },
    async remove(keys) {
      await Promise.all(keys.map(key => rm(path(key), { force: true })))
    },
  }
}
