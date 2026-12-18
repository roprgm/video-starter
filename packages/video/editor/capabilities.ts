import { canEncodeVideo, Quality } from 'mediabunny'
import { clipSizes, type Size, type Edits } from './clip'

export async function supportedHeights(source: Size, edits?: Edits) {
  const sizes = clipSizes(source, edits)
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
  return heights
}
