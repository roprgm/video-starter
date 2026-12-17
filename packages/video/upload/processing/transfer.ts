import { digest } from '#video/upload/checkpoint.ts'
import type { Update } from '#video/upload/messages.ts'
import { ConcurrentRunner } from 'mediabunny'
import type { UploadTarget } from '#video/shared/api.ts'
import { api, ApiError, retry } from '#video/client/http.ts'

async function upload(base: string, name: string, body: ArrayBuffer | Blob) {
  const { url, type } = await api<UploadTarget>(`${base}/sign`, {
    method: 'POST',
    body: { name, size: body instanceof Blob ? body.size : body.byteLength },
  })
  const response = await fetch(url, {
    method: 'PUT',
    body,
    headers: { 'Content-Type': type },
    signal: AbortSignal.timeout(120000),
  })
  if (!response.ok) {
    throw new ApiError(response.status, `Could not upload ${name} (HTTP ${response.status}).`)
  }
}

export function transfers(
  base: string,
  send: (update: Update) => void,
  confirmed: Record<string, string>,
  objects: Record<string, number>,
) {
  const runner = new ConcurrentRunner(3)
  let uploaded = 0
  let pending = 0
  let onTransfer: (() => void) | undefined

  function save(name: string, content: ArrayBuffer | Blob | OffscreenCanvas) {
    pending++
    return runner.run(async () => {
      let body: ArrayBuffer | Blob
      if (content instanceof OffscreenCanvas) {
        body = await content.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
        if (name === 'poster.jpg') {
          send({ type: 'poster', blob: body })
        }
      } else {
        body = content
      }
      const bytes = body instanceof Blob ? await body.arrayBuffer() : body
      const hash = await digest(bytes)
      if (objects[name] !== bytes.byteLength || confirmed[name] !== hash) {
        await retry(() => upload(base, name, body))
        send({ type: 'confirmed', name, hash })
      }
      uploaded += bytes.byteLength
      pending--
      onTransfer?.()
    })
  }
  function flush(progress: (fraction: number) => void) {
    const remaining = pending
    if (remaining) {
      onTransfer = () => progress(1 - pending / remaining)
    }
    return runner.flush()
  }

  return { save, flush, bytes: () => uploaded }
}
