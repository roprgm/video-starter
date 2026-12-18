import { ChevronLeft, ChevronRight, Scissors } from 'lucide-react'
import { useRef, type PointerEvent, type KeyboardEvent, type RefObject } from 'react'
import type { Trim } from '@app/video/editor'
import { durationLabel } from '@/lib/format'
import styles from './timeline.module.css'

export function frameTime(seconds: number) {
  const ticks = Math.round(seconds * 100)
  const fraction = String(ticks % 100).padStart(2, '0')
  return `${durationLabel(Math.floor(ticks / 100))}.${fraction}`
}

type TimelineProps = {
  strip: RefObject<HTMLCanvasElement | null>
  duration: number
  time: number
  range: Trim
  disabled: boolean
  seek: (time: number) => void
  trim: (range: Trim, time: number) => void
}

export function Timeline({ strip, duration, time, range, disabled, seek, trim }: TimelineProps) {
  const grab = useRef({ x: 0, time: 0 })
  const minimum = Math.min(duration, 0.1)
  const percent = (value: number) => `${duration ? Math.min(value / duration, 1) * 100 : 0}%`

  function handle(edge: keyof Trim) {
    const first = edge === 'start'
    const Chevron = first ? ChevronRight : ChevronLeft
    const min = first ? 0 : range.start + minimum
    const max = first ? range.end - minimum : duration
    const label = first ? 'Trim start' : 'Trim end'

    function move(value: number) {
      const next = Math.min(max, Math.max(min, Math.round(value * 1000) / 1000))
      trim({ ...range, [edge]: next }, first ? next : next - 0.001)
    }

    function begin(event: PointerEvent<HTMLButtonElement>) {
      if (event.isPrimary && event.button === 0) {
        grab.current = { x: event.clientX, time: range[edge] }
        event.currentTarget.setPointerCapture(event.pointerId)
      }
    }

    function drag(event: PointerEvent<HTMLButtonElement>) {
      if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId)) {
        return
      }
      const { width } = strip.current!.getBoundingClientRect()
      if (width) {
        move(grab.current.time + (event.clientX - grab.current.x) / width * duration)
      }
    }

    function keyDown(event: KeyboardEvent) {
      const step = event.shiftKey ? 1 : 0.01
      const value = range[edge]
      const keys: Record<string, number> = {
        ArrowLeft: value - step,
        ArrowDown: value - step,
        ArrowRight: value + step,
        ArrowUp: value + step,
        Home: min,
        End: max,
      }
      if (Object.hasOwn(keys, event.key)) {
        event.preventDefault()
        move(keys[event.key])
      }
    }

    return (
      <button
        type="button"
        role="slider"
        className={styles.handle}
        data-edge={edge}
        aria-label={label}
        aria-valuetext={frameTime(range[edge])}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={range[edge]}
        disabled={disabled || duration <= minimum}
        style={{ left: percent(range[edge]) }}
        onPointerDown={begin}
        onPointerMove={drag}
        onKeyDown={keyDown}
      >
        <Chevron size={20} strokeWidth={3} aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className={styles.timeline}>
      <div className={styles.strip}>
        <canvas width={1200} height={72} ref={strip} aria-hidden="true" />
        <input
          type="range"
          aria-label="Thumbnail time"
          aria-valuetext={frameTime(time)}
          min={0}
          max={Math.max(0, duration - 0.001)}
          step={0.001}
          value={time}
          disabled={disabled}
          onChange={event => seek(event.target.valueAsNumber)}
        />
        <div className={styles.shade} style={{ left: 0, width: percent(range.start) }} />
        <div className={styles.shade} style={{ left: percent(range.end), right: 0 }} />
        <div
          className={styles.selection}
          style={{ left: percent(range.start), width: percent(range.end - range.start) }}
        />
        <div className={styles.cursor} style={{ left: percent(time) }} />
        {handle('start')}
        {handle('end')}
      </div>
      <div className={styles.labels}>
        <span>{frameTime(range.start)}</span>
        <strong><Scissors size={14} /> {frameTime(range.end - range.start)}</strong>
        <span>{frameTime(range.end)}</span>
      </div>
    </div>
  )
}
