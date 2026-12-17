import { Camera, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { message } from '@app/video/client'
import { openFrames } from '@app/video/upload/local'
import { Button } from '@/components/ui/button'
import { durationLabel } from '@/lib/format'
import styles from './local-player.module.css'

type Frames = Awaited<ReturnType<typeof openFrames>>

type PlayerProps = {
  file: File
  start: number
  durationHint?: number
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

export function LocalPlayer({
  file,
  start,
  durationHint,
  initialTime,
  reading,
  setReading,
  choose,
}: PlayerProps) {
  const video = useRef<HTMLVideoElement>(null)
  const clamped = useRef<number | null>(null)
  const strip = useRef<HTMLCanvasElement>(null)
  const fallback = useRef<HTMLCanvasElement>(null)
  const pending = useRef<ReturnType<Frames['read']> | null>(null)
  const [shown, setShown] = useState<{ time: number; timestamp: number }>()
  const [frames, setFrames] = useState<Frames>()
  const [time, setTime] = useState(initialTime)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const [outside, setOutside] = useState(false)
  const manual = unsupported || outside
  const [error, setError] = useState('')
  const duration = frames?.duration ?? durationHint ?? 0

  useEffect(() => {
    const media = video.current!
    const url = URL.createObjectURL(file)
    const controller = new AbortController()
    const { signal } = controller
    media.src = url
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
    if (!manual || !frames || reading) {
      return
    }
    let current = true
    const timer = window.setTimeout(async () => {
      // Share a single decoder. Only the latest seek can start after the previous one settles.
      await pending.current?.catch(() => {})
      if (!current) {
        return
      }
      try {
        pending.current = frames.read(time)
        const { image, timestamp } = await pending.current
        const target = fallback.current
        if (current && target) {
          target.width = image.width
          target.height = image.height
          target.getContext('2d')!.drawImage(image, 0, 0)
          setShown({ time, timestamp })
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
  }, [frames, time, manual, reading])

  function seek(value: number) {
    const media = video.current!
    media.pause()
    if (!unsupported) {
      setOutside(false)
      const target = value + start
      clamped.current = target > media.duration ? target : null
      media.currentTime = target
    }
    setTime(value)
  }

  // Chrome can discover a later MP4 end only after the first seek past its reported duration.
  function retrySeek() {
    const media = video.current!
    const target = clamped.current
    if (target === null || media.seeking) {
      return
    }
    clamped.current = null
    if (target > media.duration) {
      setOutside(true)
    } else {
      media.currentTime = target
    }
  }

  function toggle() {
    if (!loaded || reading) {
      return
    }
    const media = video.current!
    if (media.paused) {
      if (media.ended) {
        media.currentTime = start
      }
      void media.play().catch(reason => {
        if (reason.name !== 'AbortError') {
          setUnsupported(true)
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
    if (manual) {
      if (shown?.time === time && fallback.current) {
        choose(shown.timestamp, fallback.current.toDataURL('image/jpeg', 0.85))
      }
      return
    }
    setReading(true)
    try {
      const { image, timestamp } = await frames.read((clamped.current ?? media.currentTime) - start)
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

  const available = !!frames && (manual || loaded) && !reading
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
          onLoadedMetadata={() => {
            seek(initialTime)
            setLoaded(true)
          }}
          onSeeked={retrySeek}
          onTimeUpdate={event => {
            if (!manual && clamped.current === null) {
              setTime(Math.max(0, event.currentTarget.currentTime - start))
            }
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setUnsupported(true)}
          onClick={toggle}
        />
        {manual && <canvas ref={fallback} aria-label="Selected frame" />}
      </div>
      <div className={styles.transport}>
        {!manual && (
          <>
            <Button
              variant="icon"
              aria-label={playLabel}
              disabled={!loaded || reading}
              onClick={toggle}
            >
              {playing && <Pause size={17} />}
              {!playing && <Play size={17} />}
            </Button>
            <Button variant="icon" aria-label={volumeLabel} onClick={() => setMuted(!muted)}>
              {muted && <VolumeX size={17} />}
              {!muted && <Volume2 size={17} />}
            </Button>
          </>
        )}
        <output aria-live="off">
          {frameTime(time)} <span>/ {durationLabel(duration)}</span>
        </output>
        <Button
          className={styles.capture}
          variant="secondary"
          disabled={!available || (manual && shown?.time !== time)}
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
          disabled={!available}
          onChange={event => seek(event.currentTarget.valueAsNumber)}
        />
      </div>
      {manual && <p>Playback unavailable. Drag along the timeline to preview frames.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
