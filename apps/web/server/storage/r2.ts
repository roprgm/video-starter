import type {
  Headers as WorkerHeaders,
  R2Bucket,
  ReadableStream as WorkerStream,
} from '@cloudflare/workers-types'
import type { Storage, StoredObject } from '@app/video/server'

export function r2Storage(bucket: R2Bucket): Storage {
  return {
    async get(key) {
      const object = await bucket.get(key)
      if (!object) {
        return undefined
      }
      return new Response(object.body as unknown as ReadableStream, {
        headers: { ETag: object.httpEtag, 'Content-Length': String(object.size) },
      })
    },
    async putImage(key, data) {
      await bucket.put(key, data, { httpMetadata: { contentType: 'image/jpeg' } })
    },
    async putJson(key, value, etag) {
      const onlyIf = new Headers(etag ? { 'If-Match': etag } : { 'If-None-Match': '*' })
      const result = await bucket.put(key, value, {
        onlyIf: onlyIf as unknown as WorkerHeaders,
        httpMetadata: { contentType: 'application/json' },
      })
      return result !== null
    },
    async upload(key, body) {
      await bucket.put(key, body as unknown as WorkerStream)
    },
    async list(prefix) {
      const objects: StoredObject[] = []
      let cursor: string | undefined
      do {
        const page = await bucket.list({ prefix, cursor })
        for (const { key, size, httpEtag } of page.objects) {
          objects.push({ key, size, etag: httpEtag })
        }
        cursor = page.truncated ? page.cursor : undefined
      } while (cursor)
      return objects
    },
    async remove(keys) {
      for (let i = 0; i < keys.length; i += 1000) {
        await bucket.delete(keys.slice(i, i + 1000))
      }
    },
  }
}
