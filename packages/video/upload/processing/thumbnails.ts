import type { VideoSample } from 'mediabunny'

const interval = 10
const columns = 5
const capacity = columns * columns

function timestamp(seconds: number) {
  const ms = Math.round(seconds * 1000)
  const hours = String(Math.floor(ms / 3600000)).padStart(2, '0')
  return hours + new Date(ms).toISOString().slice(13, 23)
}

function timeline(duration: number, width: number, height: number) {
  const cues = ['WEBVTT\n']
  for (let i = 0; i * interval < duration; i++) {
    const sheet = Math.floor(i / capacity)
    const x = (i % columns) * width
    const y = Math.floor((i % capacity) / columns) * height
    const end = Math.min(duration, (i + 1) * interval)
    cues.push(
      `${timestamp(i * interval)} --> ${timestamp(end)}\nsheet-${sheet}.jpg#xywh=${x},${y},${width},${height}\n`,
    )
  }
  return cues.join('\n')
}

type SaveImage = (name: string, image: OffscreenCanvas) => Promise<void>

function posterColors(poster: OffscreenCanvas) {
  const context = new OffscreenCanvas(2, 2).getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(poster, 0, 0, 2, 2)
  const { data } = context.getImageData(0, 0, 2, 2)
  const rgb = data.filter((_, index) => index % 4 !== 3)
  return Array.from(rgb, byte => byte.toString(16).padStart(2, '0')).join('')
}

export function thumbnails(width: number, height: number, save: SaveImage) {
  const ratio = Math.min(1, 180 / Math.max(width, height))
  const w = Math.round(width * ratio)
  const h = Math.round(height * ratio)
  let preview: string | undefined
  let count = 0
  let sheet: OffscreenCanvas | undefined
  let sheets = 0

  async function flush() {
    if (sheet) {
      await save(`sheet-${sheets++}.jpg`, sheet)
      sheet = undefined
    }
  }

  async function capture(frame: VideoSample) {
    if (!count) {
      const poster = new OffscreenCanvas(width, height)
      frame.draw(poster.getContext('2d')!, 0, 0, width, height)
      preview = posterColors(poster)
      await save('poster.jpg', poster)
    }
    do {
      sheet ??= new OffscreenCanvas(w * columns, h * columns)
      const x = (count % columns) * w
      const y = Math.floor((count % capacity) / columns) * h
      frame.draw(sheet.getContext('2d')!, x, y, w, h)
      count++
      if (count % capacity === 0) {
        await flush()
      }
    } while (frame.timestamp >= count * interval)
    return frame
  }

  return {
    process(frame: VideoSample) {
      if (!count || frame.timestamp >= count * interval) {
        return capture(frame)
      }
      return frame
    },
    async finish(duration: number) {
      await flush()
      return { sheets, preview, vtt: timeline(Math.min(count * interval, duration), w, h) }
    },
  }
}
