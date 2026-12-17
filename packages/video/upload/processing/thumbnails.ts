import type { VideoSample } from 'mediabunny'

const interval = 1
const maxColumns = 5
const capacity = maxColumns * maxColumns

function sheetColumns(frames: number) {
  let best = maxColumns
  for (let n = maxColumns - 1; n >= Math.ceil(frames / maxColumns); n--) {
    if (n * Math.ceil(frames / n) < best * Math.ceil(frames / best)) {
      best = n
    }
  }
  return best
}

function timestamp(seconds: number) {
  const ms = Math.round(seconds * 1000)
  const hours = String(Math.floor(ms / 3600000)).padStart(2, '0')
  return hours + new Date(ms).toISOString().slice(13, 23)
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

export function thumbnails(width: number, height: number, duration: number, save: SaveImage, posterTime = 0) {
  const ratio = Math.min(1, 180 / Math.max(width, height))
  const w = Math.round(width * ratio)
  const h = Math.round(height * ratio)
  // The picker stores a frame start. Summing the prior frame's duration can cross a cut.
  const posterUs = Math.round(posterTime * 1_000_000)
  const durationMs = Math.max(1, Math.round(duration * 1000))
  const total = Math.ceil(durationMs / (interval * 1000))
  const cues = ['WEBVTT\n']
  let across = maxColumns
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

  function needsCapture(frame: VideoSample) {
    const next = count * interval * 1_000_000
    const end = frame.microsecondTimestamp + frame.microsecondDuration
    return count < total && (!count || frame.microsecondTimestamp >= next || end > next)
  }

  function needsPoster(frame: VideoSample) {
    return !preview && Math.round(frame.timestamp * 1_000_000) >= posterUs
  }

  async function capture(frame: VideoSample) {
    if (needsPoster(frame)) {
      const poster = new OffscreenCanvas(width, height)
      frame.draw(poster.getContext('2d')!, 0, 0, width, height)
      preview = posterColors(poster)
      await save('poster.jpg', poster)
    }
    while (needsCapture(frame)) {
      const cell = count % capacity
      if (!sheet) {
        const frames = Math.min(capacity, total - count)
        across = sheetColumns(frames)
        sheet = new OffscreenCanvas(w * across, h * Math.ceil(frames / across))
      }
      const x = (cell % across) * w
      const y = Math.floor(cell / across) * h
      frame.draw(sheet.getContext('2d')!, x, y, w, h)
      const end = Math.min(duration, (count + 1) * interval)
      cues.push(
        `${timestamp(count * interval)} --> ${timestamp(end)}\nsheet-${sheets}.jpg#xywh=${x},${y},${w},${h}\n`,
      )
      count++
      if (count % capacity === 0) {
        await flush()
      }
    }
    return frame
  }

  return {
    process(frame: VideoSample) {
      if (needsCapture(frame) || needsPoster(frame)) {
        return capture(frame)
      }
      return frame
    },
    async finish() {
      await flush()
      return { sheets, preview, vtt: cues.join('\n') }
    },
  }
}
