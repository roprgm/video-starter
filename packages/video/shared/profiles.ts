export type Rendition = { width: number; height: number; bitrate: number }

export const profiles = [
  { height: 480, bitrate: 1_200_000 },
  { height: 1080, bitrate: 4_800_000 },
]

export const segmentDuration = 6
export const audioBitrate = 128_000

function even(value: number) {
  return Math.floor(value / 2) * 2
}

export function renditions(width: number, height: number) {
  const short = Math.min(width, height)
  const long = Math.max(width, height)
  if (short < 2) {
    throw new Error('Invalid video dimensions.')
  }
  const sizes: Rendition[] = []
  for (const profile of profiles) {
    const scale = Math.min(1, profile.height / short, (profile.height * (16 / 9)) / long)
    const w = even(width * scale + 1e-6)
    const h = even(height * scale + 1e-6)
    if (w < 2 || h < 2) {
      throw new Error('Unsupported aspect ratio.')
    }
    const previous = sizes.at(-1)
    if (!previous || previous.width !== w || previous.height !== h) {
      sizes.push({ width: w, height: h, bitrate: profile.bitrate })
    }
    if (scale === 1) {
      break
    }
  }
  return sizes
}
