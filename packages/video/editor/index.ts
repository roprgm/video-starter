import type { Size, Edits } from './clip'
export { queuePreview } from './preview'
export * from './clip'

export async function openFrames(file: File, signal: AbortSignal) {
  const frames = await import('./frames')
  return frames.openFrames(file, signal)
}

export async function availableHeights(source: Size, edits?: Edits) {
  const { supportedHeights } = await import('./capabilities')
  return supportedHeights(source, edits)
}
