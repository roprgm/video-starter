import { CanvasSink, EncodedPacketSink } from 'mediabunny'
import { inspect, openSource } from './source'

function matchesFrame(media: HTMLVideoElement, timestamp: number) {
  try {
    const displayed = new VideoFrame(media)
    const matches = Math.abs(displayed.timestamp - timestamp * 1e6) <= 1
    displayed.close()
    return matches
  } catch {
    return false
  }
}

export async function openFrames(file: File, signal: AbortSignal) {
  const input = openSource(file)
  signal.addEventListener('abort', () => input.dispose(), { once: true })
  try {
    signal.throwIfAborted()
    const { video, start, width, height } = await inspect(input)
    const first = await video.getFirstTimestamp()
    const end = (await video.getDurationFromMetadata()) ?? (await video.computeDuration())
    if (!Number.isFinite(end) || end <= start) {
      throw new Error('Could not read the video duration.')
    }
    const packets = new EncodedPacketSink(video)
    const scale = Math.min(1, 960 / Math.max(width, height))
    const sink = new CanvasSink(video, {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
      fit: 'contain',
      poolSize: 1,
    })
    return {
      duration: end - start,
      async drawStrip(canvas: HTMLCanvasElement) {
        const tiles = 10
        const w = canvas.width / tiles
        const h = canvas.height
        const context = canvas.getContext('2d')!
        const strip = new CanvasSink(video, { width: w, height: h, fit: 'cover', poolSize: 1 })
        const times = Array.from({ length: tiles }, (_, i) => first + (end - first) * i / tiles)
        let index = 0
        for await (const frame of strip.canvasesAtTimestamps(times)) {
          if (frame) {
            context.drawImage(frame.canvas, index * w, 0)
          }
          index++
        }
      },
      // Reuse a settled native seek. Only the exact source timestamp needs a demux lookup.
      async snapshot(media: HTMLVideoElement, time: number) {
        if (media.seeking || media.readyState < 2 || time + start < first) {
          return this.read(time)
        }
        const packet = await packets.getPacket(time + start, { metadataOnly: true })
        // At a cut, currentTime can advance before the browser paints the new frame.
        if (!packet || !matchesFrame(media, packet.timestamp)) {
          return this.read(time)
        }
        const image = document.createElement('canvas')
        image.width = Math.max(1, Math.round(width * scale))
        image.height = Math.max(1, Math.round(height * scale))
        image.getContext('2d')!.drawImage(media, 0, 0, image.width, image.height)
        return { image, timestamp: Math.max(0, packet.timestamp - start) }
      },
      async read(time: number) {
        const frame = await sink.getCanvas(Math.max(first, Math.min(end - 0.000001, time + start)))
        if (!frame) {
          throw new Error('Could not decode this frame.')
        }
        return {
          image: frame.canvas,
          timestamp: Math.max(0, frame.timestamp - start),
        }
      },
    }
  } catch (error) {
    input.dispose()
    throw error
  }
}
