import { ConcurrentRunner } from 'mediabunny'
import type { UploadTarget } from '#video/shared/api.ts'
import { api, ApiError, retry } from '#video/client/http.ts'

async function upload(base: string, name: string, body: ArrayBuffer | Blob) {
  const { url, type } = await api<UploadTarget>(`${base}/sign`, {
    method: 'POST',
    body: { name },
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

export function transfers(base: string, preview: (blob: Blob) => void) {
  const runner = new ConcurrentRunner(3)
  let uploaded = 0

  function save(name: string, content: ArrayBuffer | Blob | OffscreenCanvas) {
    return runner.run(async () => {
      let body: ArrayBuffer | Blob
      if (content instanceof OffscreenCanvas) {
        body = await content.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
        if (name === 'poster.jpg') {
          preview(body)
        }
      } else {
        body = content
      }
      await retry(() => upload(base, name, body))
      uploaded += body instanceof Blob ? body.size : body.byteLength
    })
  }
  return { save, flush: () => runner.flush(), bytes: () => uploaded }
}
