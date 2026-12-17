import { Camera, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { message } from '@app/video/client'
import { openFrames } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { durationLabel } from '@/lib/format'
import styles from './local-player.module.css'

type Frames = Awaited<ReturnType<typeof openFrames>>

type PlayerProps = {
  file: File
  initialTime: number
  reading: boolean
  setReading: (reading: boolean) => void
  choose: (time: number, preview: string) => void
}

export function frameTime(seconds: number) {
  const ticks = Math.round(seconds * 100)
  const fraction = String(ticks % 100).padStart(2, '0')
  return `${durationLabel(Math.floor(ticks / 100))}.${fraction}`
}

export function LocalPlayer({ file, initialTime, reading, setReading, choose }: PlayerProps) {
  const video = useRef<HTMLVideoElement>(null)
  const strip = useRef<HTMLCanvasElement>(null)
  const fallback = useRef<HTMLCanvasElement>(null)
  const [frames, setFrames] = useState<Frames>()
  const [time, setTime] = useState(initialTime)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [manual, setManual] = useState(false)
  const [error, setError] = useState('')
  const duration = frames?.duration ?? 0

  useEffect(() => {
    const media = video.current!
    const url = URL.createObjectURL(file)
    media.src = url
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
    return () => {
      controller.abort()
      media.pause()
      media.removeAttribute('src')
      media.load()
      URL.revokeObjectURL(url)
    }
  }, [file])

  // WebCodecs can read some containers the native player cannot play.
  useEffect(() => {
    if (!manual || !frames) {
      return
    }
    let current = true
    const timer = window.setTimeout(async () => {
      try {
        const { image } = await frames.read(time)
        const target = fallback.current
        if (current && target) {
          target.width = image.width
          target.height = image.height
          target.getContext('2d')!.drawImage(image, 0, 0)
          setError('')
        }
      } catch (reason) {
        if (current) {
          setError(message(reason))
        }
      }
    }, 70)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [frames, time, manual])

  function seek(value: number) {
    const media = video.current!
    media.pause()
    if (!manual) {
      media.currentTime = value
    }
    setTime(value)
  }

  function toggle() {
    const media = video.current!
    if (media.paused) {
      void media.play().catch(reason => {
        if (reason.name !== 'AbortError') {
          setManual(true)
        }
      })
    } else {
      media.pause()
    }
  }

  async function capture() {
    if (!frames) {
      return
    }
    const media = video.current!
    media.pause()
    const position = manual ? time : media.currentTime
    setReading(true)
    try {
      const { image, timestamp } = await frames.read(position)
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      canvas.getContext('2d')!.drawImage(image, 0, 0)
      choose(timestamp, canvas.toDataURL('image/jpeg', 0.85))
      setError('')
    } catch (reason) {
      setError(message(reason))
    } finally {
      setReading(false)
    }
  }

  const playLabel = playing ? 'Pause preview' : 'Play preview'
  const volumeLabel = muted ? 'Unmute preview' : 'Mute preview'
  const progress = duration ? Math.min(time / duration, 1) : 0
  return (
    <div className={styles.player}>
      <div className={styles.stage}>
        <video
          ref={video}
          hidden={manual}
          playsInline
          muted={muted}
          aria-label="Local video preview"
          onLoadedMetadata={event => { event.currentTarget.currentTime = initialTime }}
          onTimeUpdate={event => {
            if (!manual) {
              setTime(event.currentTarget.currentTime)
            }
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setManual(true)}
          onClick={toggle}
        />
        {manual && <canvas ref={fallback} aria-label="Selected frame" />}
      </div>
      <div className={styles.transport}>
        {!manual && (
          <>
            <Button variant="icon" aria-label={playLabel} onClick={toggle}>
              {playing && <Pause size={17} />}
              {!playing && <Play size={17} />}
            </Button>
            <Button variant="icon" aria-label={volumeLabel} onClick={() => setMuted(!muted)}>
              {muted && <VolumeX size={17} />}
              {!muted && <Volume2 size={17} />}
            </Button>
          </>
        )}
        <output>{frameTime(time)} <span>/ {durationLabel(duration)}</span></output>
        <Button
          className={styles.capture}
          variant="secondary"
          disabled={!frames || reading}
          onClick={capture}
        >
          <Camera size={16} /> Use frame
        </Button>
      </div>
      <div className={styles.strip}>
        <canvas width={1200} height={72} ref={strip} aria-hidden="true" />
        <div className={styles.cursor} style={{ left: `${progress * 100}%` }} />
        <input
          type="range"
          aria-label="Thumbnail time"
          aria-valuetext={frameTime(time)}
          min={0}
          max={Math.max(0, duration - 0.001)}
          step={0.001}
          value={time}
          disabled={!frames || reading}
          onChange={event => seek(event.currentTarget.valueAsNumber)}
        />
      </div>
      {manual && <p>Playback unavailable. Drag along the timeline to preview frames.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
