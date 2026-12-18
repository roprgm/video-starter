import { renditions } from '#video/shared/profiles.ts'

export const aspects = ['Original', '16:9', '1:1', '4:5', '9:16'] as const
export type Size = { width: number; height: number }
export type Trim = { start: number; end: number }
export type Edits = {
  rotate: 0 | 90 | 180 | 270
  aspect: typeof aspects[number]
  position: number
  trim?: Trim
}

export const original: Edits = { rotate: 0, aspect: 'Original', position: 0.5 }

// Coordinates are in display pixels, after both intrinsic and user rotation.
export function framing(source: Size, { rotate, aspect, position } = original) {
  if (
    !aspects.includes(aspect) ||
    ![0, 90, 180, 270].includes(rotate) ||
    !Number.isFinite(position) ||
    position < 0 ||
    position > 1
  ) {
    throw new Error('Invalid video framing.')
  }
  const sideways = rotate % 180 !== 0
  const w = sideways ? source.height : source.width
  const h = sideways ? source.width : source.height
  const [x, y] = aspect.split(':').map(Number)
  const ratio = aspect === 'Original' ? w / h : x / y
  // Match the even pixel dimensions required by our AVC encoder.
  const width = aspect === 'Original' ? w : Math.max(2, 2 * Math.floor(Math.min(w, h * ratio) / 2))
  const height = aspect === 'Original' ? h : Math.max(2, 2 * Math.floor(Math.min(h, w / ratio) / 2))
  const horizontal = w - width > h - height
  const left = Math.round((w - width) * position)
  const top = Math.round((h - height) * position)
  const crop = { left, top, width, height }
  return {
    rotate,
    crop,
    horizontal,
    travel: horizontal ? (w - width) / width : (h - height) / height,
    movable: width < w || height < h,
    centerX: w / 2 - left,
    centerY: h / 2 - top,
  }
}

export function clipSizes(source: Size, edits?: Edits) {
  const { width, height } = framing(source, edits).crop
  return renditions(width, height)
}

export function clipTiming(start: number, duration: number, poster = 0, trim?: Trim) {
  if (!trim) {
    return { duration, poster }
  }
  if (!(trim.start >= 0 && trim.start < trim.end && trim.end <= duration + 0.001)) {
    throw new Error('Invalid trim range. Check the original file.')
  }
  return {
    duration: trim.end - trim.start,
    poster: poster >= trim.start && poster < trim.end ? poster - trim.start : 0,
    trim: { start: start + trim.start, end: start + trim.end },
  }
}
