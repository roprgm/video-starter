import { CanvasSink, canEncodeVideo, Quality } from 'mediabunny'
import { inspect, openSource } from './source'

export async function analyze(file: File, signal: AbortSignal) {
  const input = openSource(file)
  const dispose = () => input.dispose()
  signal.addEventListener('abort', dispose, { once: true })
  try {
    signal.throwIfAborted()
    const { video, start, end, width, height, sizes } = await inspect(input)
    const heights: number[] = []
    for (const size of sizes) {
      const supported = await canEncodeVideo('avc', {
        width: size.width,
        height: size.height,
        quality: new Quality({ bitrate: size.bitrate }),
      })
      if (supported) {
        heights.push(Math.min(size.width, size.height))
      }
    }
    if (!heights.length) {
      throw new Error('This device cannot encode the available resolutions.')
    }
    const sink = new CanvasSink(video, { width: 320, height: 180, fit: 'cover' })
    const frame = await sink.getCanvas(await video.getFirstTimestamp())
    if (!frame) {
      throw new Error('Could not decode the first frame.')
    }
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 180
    canvas.getContext('2d')!.drawImage(frame.canvas, 0, 0)
    const preview = canvas.toDataURL('image/jpeg', 0.8)
    const duration = end == null ? undefined : end - start
    return { width, height, duration, heights, preview }
  } finally {
    signal.removeEventListener('abort', dispose)
    dispose()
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
    const scale = Math.min(1, 960 / Math.max(width, height))
    const sink = new CanvasSink(video, {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
      fit: 'contain',
      poolSize: 1,
    })
    return {
      start,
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
