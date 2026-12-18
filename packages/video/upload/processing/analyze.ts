import { CanvasSink } from 'mediabunny'
import { inspect, openSource } from '#video/editor/source.ts'
import { supportedHeights } from '#video/editor/capabilities.ts'

export async function analyze(file: File, signal: AbortSignal) {
  const input = openSource(file)
  const dispose = () => input.dispose()
  signal.addEventListener('abort', dispose, { once: true })
  try {
    signal.throwIfAborted()
    const { video, start, end, width, height } = await inspect(input)
    const heights = await supportedHeights({ width, height })
    const scale = Math.min(1, 480 / Math.max(width, height))
    const sink = new CanvasSink(video, {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
      fit: 'contain',
    })
    const frame = await sink.getCanvas(await video.getFirstTimestamp())
    if (!frame) {
      throw new Error('Could not decode the first frame.')
    }
    const canvas = document.createElement('canvas')
    canvas.width = frame.canvas.width
    canvas.height = frame.canvas.height
    canvas.getContext('2d')!.drawImage(frame.canvas, 0, 0)
    const preview = canvas.toDataURL('image/jpeg', 0.8)
    const duration = end == null ? undefined : end - start
    return { width, height, start, duration, heights, preview }
  } finally {
    signal.removeEventListener('abort', dispose)
    dispose()
  }
}
