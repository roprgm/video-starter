import { Camera, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { message } from '@app/video/client'
import type { Size, Edits } from '@app/video/editor'
import { jpeg, useFrames } from './use-frames'
import { FramedMedia } from './framing'
import { Timeline, frameTime } from './timeline'
import { Button } from '@/components/ui/button'
import { durationLabel } from '@/lib/format'
import styles from './local-player.module.css'

type PlayerProps = {
  edits: Edits
  source: Size & { start: number; duration?: number }
  change: (edits: Edits) => void
  missingPoster: boolean
  file: File
  initialTime: number
  reading: boolean
  setReading: (reading: boolean) => void
  choose: (time: number, preview: string) => void
}

export function LocalPlayer({
  source,
  edits,
  change,
  missingPoster,
  file,
  initialTime,
  reading,
  setReading,
  choose,
}: PlayerProps) {
  const { start } = source
  const video = useRef<HTMLVideoElement>(null)
  const clamped = useRef<number | null>(null)
  const [time, setTime] = useState(initialTime)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [unsupported, setUnsupported] = useState(false)
  const [outside, setOutside] = useState(false)
  const manual = unsupported || outside
  const [error, setError] = useState('')
  const { strip, fallback, frames, shown } = useFrames({
    file,
    manualTime: manual ? time : undefined,
    posterTime: missingPoster ? edits.trim?.start : undefined,
    reading,
    choose,
    setError,
  })
  const duration = frames?.duration ?? source.duration ?? 0
  const range = edits.trim ?? { start: 0, end: duration }

  useEffect(() => {
    const media = video.current!
    const url = URL.createObjectURL(file)
    media.src = url
    return () => {
      media.pause()
      media.removeAttribute('src')
      media.load()
      URL.revokeObjectURL(url)
    }
  }, [file])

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
    if (target > media.duration) {
      // durationchange can arrive after seeked. Keep the requested position until then.
      setOutside(true)
      return
    }
    clamped.current = null
    setOutside(false)
    media.currentTime = target
  }

  useEffect(() => {
    if (!playing || !edits.trim) {
      return
    }
    const media = video.current!
    const end = start + edits.trim.end
    let frame = 0
    function checkEnd() {
      if (media.currentTime >= end) {
        media.pause()
        media.currentTime = end - 0.001
      } else {
        frame = requestAnimationFrame(checkEnd)
      }
    }
    checkEnd()
    return () => cancelAnimationFrame(frame)
  }, [playing, edits.trim, start])

  function toggle() {
    if (manual || !loaded || reading) {
      return
    }
    const media = video.current!
    if (media.paused) {
      if (media.ended || time < range.start || time >= range.end - 0.002) {
        media.currentTime = start + range.start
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
        choose(Math.max(range.start, shown.timestamp), fallback.current.toDataURL('image/jpeg', 0.85))
      }
      return
    }
    setReading(true)
    try {
      const requested = (clamped.current ?? media.currentTime) - start
      const position = Math.max(range.start, Math.min(requested, range.end - 0.000001))
      const frame = position === requested && !playing && clamped.current === null
        ? await frames.snapshot(media, position)
        : await frames.read(position)
      choose(Math.max(range.start, frame.timestamp), jpeg(frame.image))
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
  const last = Math.max(range.start, range.end - 0.001)
  return (
    <div className={styles.player}>
      <div className={styles.stage}>
        <FramedMedia
          source={source}
          edits={edits}
          onPosition={position => change({ ...edits, position })}
          onTap={toggle}
        >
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
            onDurationChange={retrySeek}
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
        </FramedMedia>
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
          disabled={!available || (manual && (missingPoster || shown?.time !== time))}
          onClick={capture}
        >
          <Camera size={16} /> Use frame
        </Button>
      </div>
      <Timeline
        strip={strip}
        time={time}
        range={range}
        duration={duration}
        disabled={!available}
        seek={value => seek(Math.max(range.start, Math.min(value, last)))}
        trim={(next, value) => {
          change({ ...edits, trim: next })
          seek(value)
        }}
      />
      {manual && <p>Playback unavailable. Drag along the timeline to preview frames.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
