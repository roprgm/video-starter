import { BlobSource, Input, MATROSKA, MP4, QTFF, WEBM, canEncodeAudio } from 'mediabunny'
import { api, message, retry } from '#video/client/http.ts'
import type { Video } from '#video/shared/video.ts'
import type { Publication } from '#video/shared/api.ts'
import { encodeLayer } from './layer'
import type { Job, Update } from '#video/upload/messages.ts'
import { renditions } from '#video/shared/profiles.ts'
import { thumbnails } from './thumbnails'
import { transfers } from './transfer'

function send(update: Update) {
  self.postMessage(update)
}

async function inspect(input: Input) {
  const video = await input.getPrimaryVideoTrack()
  if (!video || !(await video.canDecode())) {
    throw new Error('No supported video track found. Try an H.264 MP4 in desktop Chrome.')
  }
  const audio = await input.getPrimaryAudioTrack()
  if (audio && !(await canEncodeAudio('aac'))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder')
    registerAacEncoder()
  }
  const tracks = audio ? [video, audio] : [video]
  const start = Math.max(0, await input.getFirstTimestamp(tracks))
  const duration =
    ((await input.getDurationFromMetadata(tracks)) ?? (await input.computeDuration(tracks))) -
    start
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('Could not read the duration of this video.')
  }
  const sizes = renditions(await video.getDisplayWidth(), await video.getDisplayHeight())
  return { sizes, duration }
}

async function encode(base: string, input: Input) {
  const { sizes, duration } = await inspect(input)
  const uploads = transfers(base, blob => send({ type: 'poster', blob }))
  const previews = thumbnails(sizes[0].width, sizes[0].height, uploads.save)
  let master = ''
  let sheets = 0
  let preview: string | undefined
  for (const [index, size] of sizes.entries()) {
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
        send({ type: 'encoding', percent, height, uploaded: uploads.bytes() }),
    })
    master = result.master
    if (index === 0) {
      const timeline = await previews.finish(duration)
      sheets = timeline.sheets
      preview = timeline.preview
      await uploads.save('timeline.vtt', new Blob([timeline.vtt]))
    }
    send({ type: 'finishing' })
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
    const published = await retry(() =>
      api<Video>(`${base}/complete`, { method: 'POST', body: metadata }),
    )
    if (more) {
      send({ type: 'playable', video: published })
    } else {
      send({ type: 'done', video: published })
    }
  }
}

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const input = new Input({
    source: new BlobSource(data.file),
    formats: [MP4, QTFF, WEBM, MATROSKA],
  })
  try {
    await encode(data.base, input)
  } catch (reason) {
    send({ type: 'failed', error: message(reason) })
  } finally {
    input.dispose()
  }
}
