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
