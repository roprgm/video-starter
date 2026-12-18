import { useEffect, useRef, useState } from 'react'
import { openFrames } from '@app/video/editor'
import { message } from '@app/video/client'

type Frames = Awaited<ReturnType<typeof openFrames>>

type Options = {
  file: File
  manualTime?: number
  posterTime?: number
  reading: boolean
  choose: (time: number, preview: string) => void
  setError: (message: string) => void
}

export function jpeg(image: HTMLCanvasElement | OffscreenCanvas) {
  if (image instanceof HTMLCanvasElement) {
    return image.toDataURL('image/jpeg', 0.85)
  }
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  return canvas.toDataURL('image/jpeg', 0.85)
}

export function useFrames({ file, manualTime, posterTime, reading, choose, setError }: Options) {
  const strip = useRef<HTMLCanvasElement>(null)
  const fallback = useRef<HTMLCanvasElement>(null)
  const pending = useRef<ReturnType<Frames['read']> | null>(null)
  const [shown, setShown] = useState<{ time: number; timestamp: number }>()
  const [frames, setFrames] = useState<Frames>()

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    openFrames(file, signal).then(source => {
      if (!signal.aborted && strip.current) {
        setFrames(source)
        // The filmstrip is optional. Seeking still works when a sample cannot be decoded.
        void source.drawStrip(strip.current).catch(() => {})
      }
    }, reason => {
      if (!signal.aborted) {
        setError(message(reason))
      }
    })
    return () => controller.abort()
  }, [file, setError])

  // Automatic posters and manual scrubbing share a single decoder. Drop superseded seeks.
  const time = posterTime ?? manualTime
  useEffect(() => {
    if (!frames || reading || time === undefined) {
      return
    }
    let current = true
    const timer = window.setTimeout(async () => {
      await pending.current?.catch(() => {})
      if (!current) {
        return
      }
      try {
        pending.current = frames.read(time)
        const { image, timestamp } = await pending.current
        if (!current) {
          return
        }
        setError('')
        if (posterTime !== undefined) {
          choose(time, jpeg(image))
        } else if (fallback.current) {
          const target = fallback.current
          target.width = image.width
          target.height = image.height
          target.getContext('2d')!.drawImage(image, 0, 0)
          setShown({ time, timestamp })
        }
      } catch (reason) {
        if (current) {
          setError(message(reason))
        }
      }
    }, posterTime === undefined ? 70 : 140)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [frames, time, posterTime, reading, choose, setError])

  return { strip, fallback, frames, shown }
}
