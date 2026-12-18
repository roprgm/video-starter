import { type Input, canEncodeAudio } from 'mediabunny'
import { api, ApiError, message, retry } from '#video/client/http.ts'
import type { Video } from '#video/shared/video.ts'
import type { Publication, UploadState } from '#video/shared/api.ts'
import { encodeHls } from './hls'
import type { Job, Update } from '#video/upload/messages.ts'
import { inspect, openSource } from '#video/editor/source.ts'
import { clipSizes, clipTiming, framing } from '#video/editor/clip.ts'
import { thumbnails } from './thumbnails'
import { transfers } from './transfer'

function send(update: Update) {
  self.postMessage(update)
}

function complete(base: string, body: Publication) {
  return retry(() => api<Video>(`${base}/complete`, { method: 'POST', body }))
}

async function encode({ base, resume, confirmed, publication, heights, edits, posterTime }: Job, input: Input) {
  const state = resume ? await retry(() => api<UploadState>(`${base}/pending`)) : undefined
  if (state && !state.video.pending) {
    send({ type: 'done', video: state.video })
    return
  }
  if (state && publication?.heights) {
    try {
      send({ type: 'done', video: await complete(base, publication) })
      return
    } catch (error) {
      // Rebuild rejected metadata or missing objects from the reselected source.
      if (!(error instanceof ApiError) || ![400, 409].includes(error.status)) {
        throw error
      }
    }
  }

  const source = await inspect(input)
  const sizes = clipSizes(source, edits).filter(size => heights.includes(Math.min(size.width, size.height)))
  if (!sizes.length || sizes.length !== heights.length) {
    throw new Error('The selected resolutions do not match this file.')
  }
  if (source.audio && !(await canEncodeAudio('aac'))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
    registerAacEncoder()
  }
  const length = (source.end ?? (await input.computeDuration(source.tracks))) - source.start
  if (!Number.isFinite(length) || length <= 0) {
    throw new Error('Could not read the duration of this video.')
  }
  const { duration, trim, poster } = clipTiming(source.start, length, posterTime, edits?.trim)
  const { rotate, crop, movable } = framing(source, edits)
  const objects = state?.objects ?? {}
  const uploads = transfers(base, send, confirmed, objects)
  const completed = state?.video.heights.length ?? 0
  if (state && completed) {
    send({ type: 'playable', video: state.video })
  }
  const resolutions = sizes.map(size => Math.min(size.width, size.height))
  const encoding = resolutions.slice(completed)
  // Audio padding can extend the container past the last video frame.
  const videoEnd = await source.video.getDurationFromMetadata()
  const previewDuration = videoEnd != null && videoEnd > source.start
    ? Math.min(duration, videoEnd - (trim?.start ?? source.start))
    : duration
  const previews = thumbnails(sizes[0].width, sizes[0].height, previewDuration, uploads.save, poster)
  const segments = await encodeHls({
    input,
    sizes: sizes.slice(completed),
    trim,
    rotate,
    crop: movable ? crop : undefined,
    previousMaster: state?.master,
    save: uploads.save,
    process: completed ? undefined : previews.process,
    progress: percent =>
      send({
        type: 'encoding',
        heights: encoding,
        percent: Math.floor(percent * 0.9),
        uploaded: (state?.video.bytes ?? 0) + uploads.bytes(),
      }),
  })
  let sheets = Object.keys(objects).filter(name => name.startsWith('sheet-')).length
  let preview: string | undefined
  if (!completed) {
    const timeline = await previews.finish()
    sheets = timeline.sheets
    preview = timeline.preview
    await uploads.save('timeline.vtt', new Blob([timeline.vtt]))
  }
  send({ type: 'finishing', percent: 90 })
  await uploads.flush(fraction => {
    send({ type: 'finishing', percent: 90 + Math.floor(fraction * 8) })
  })
  const metadata: Publication = {
    heights: resolutions,
    duration,
    segments,
    sheets,
    preview,
  }
  send({ type: 'finishing', percent: 99, publication: metadata })
  send({ type: 'done', video: await complete(base, metadata) })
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
