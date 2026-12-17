import { type Input, canEncodeAudio } from 'mediabunny'
import { api, message, retry } from '#video/client/http.ts'
import type { Video } from '#video/shared/video.ts'
import type { Publication, UploadState } from '#video/shared/api.ts'
import { encodeLayer } from './layer'
import type { Job, Update } from '#video/upload/messages.ts'
import { inspect, openSource } from './source'
import { thumbnails } from './thumbnails'
import { transfers } from './transfer'

function send(update: Update) {
  self.postMessage(update)
}

function complete(base: string, body: Publication) {
  return retry(() => api<Video>(`${base}/complete`, { method: 'POST', body }))
}

async function encode({ base, resume, confirmed, publication, heights }: Job, input: Input) {
  const source = await inspect(input)
  const sizes = source.sizes.filter(size => heights.includes(Math.min(size.width, size.height)))
  if (!sizes.length || sizes.length !== heights.length) {
    throw new Error('The selected resolutions do not match this file.')
  }
  if (source.audio && !(await canEncodeAudio('aac'))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
    registerAacEncoder()
  }
  const duration = (source.end ?? (await input.computeDuration(source.tracks))) - source.start
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('Could not read the duration of this video.')
  }
  const pending = () => retry(() => api<UploadState>(`${base}/pending`))
  let state = resume ? await pending() : undefined
  if (publication && state?.video.pending === publication.layer) {
    await complete(base, publication)
    state = await pending()
  }
  if (state && !state.video.pending) {
    send({ type: 'done', video: state.video })
    return
  }
  const objects = state?.objects ?? {}
  const uploads = transfers(base, send, confirmed, objects)
  const previews = thumbnails(sizes[0].width, sizes[0].height, uploads.save)
  let master = state?.master ?? ''
  let sheets = Object.keys(objects).filter(name => name.startsWith('sheet-')).length
  const completed = state?.video.heights.length ?? 0
  if (state && completed) {
    send({ type: 'playable', video: state.video })
  }
  const weights = sizes.map(size => size.width * size.height)
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let finished = 0
  let preview: string | undefined
  for (const [index, size] of sizes.entries()) {
    const weight = weights[index]
    if (index < completed) {
      finished += weight
      continue
    }
    // Reserve the last part of each pass for pending transfers and publication.
    const overall = (fraction: number) =>
      Math.floor((100 * (finished + weight * fraction)) / total)
    const layer = index + 1
    const height = Math.min(size.width, size.height)
    const more = layer < sizes.length
    const result = await encodeLayer({
      input,
      layer,
      size,
      master,
      save: uploads.save,
      process: index === 0 ? previews.process : undefined,
      progress: percent =>
        send({
          type: 'encoding',
          percent: overall(percent * 0.0095),
          height,
          uploaded: (state?.video.bytes ?? 0) + uploads.bytes(),
        }),
    })
    master = result.master
    if (index === 0) {
      const timeline = await previews.finish(duration)
      sheets = timeline.sheets
      preview = timeline.preview
      await uploads.save('timeline.vtt', new Blob([timeline.vtt]))
    }
    send({ type: 'finishing', percent: overall(0.95) })
    await uploads.flush()
    const metadata: Publication = {
      layer,
      height,
      duration,
      segments: result.segments,
      sheets,
      preview,
      more,
    }
    send({ type: 'finishing', percent: overall(0.99), publication: metadata })
    const published = await complete(base, metadata)
    finished += weight
    if (more) {
      send({ type: 'playable', video: published })
    } else {
      send({ type: 'done', video: published })
    }
  }
}

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const input = openSource(data.file)
  try {
    await encode(data, input)
  } catch (reason) {
    send({ type: 'failed', error: message(reason) })
  } finally {
    input.dispose()
  }
}
