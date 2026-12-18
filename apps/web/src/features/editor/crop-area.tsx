import { MoveHorizontal, MoveVertical } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import styles from './framing.module.css'

type Props = {
  horizontal: boolean
  travel: number
  position: number
  change: (position: number) => void
  onTap?: () => void
}

export function CropArea({ horizontal, travel, position, change, onTap }: Props) {
  const [dragging, setDragging] = useState(false)
  const grab = useRef({ x: 0, y: 0, position: 0, distance: 0, moved: false })
  const Arrow = horizontal ? MoveHorizontal : MoveVertical
  const axis = horizontal ? 'horizontal' : 'vertical'

  function move(value: number) {
    change(Math.max(0, Math.min(1, value)))
  }

  function begin(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) {
      return
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    grab.current = {
      x: event.clientX,
      y: event.clientY,
      position,
      distance: travel * (horizontal ? bounds.width : bounds.height),
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event: PointerEvent) {
    const start = grab.current
    if (!event.isPrimary || !event.currentTarget.hasPointerCapture(event.pointerId) || !start.distance) {
      return
    }
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    const threshold = event.pointerType === 'touch' ? 10 : 3
    if (!start.moved) {
      if (Math.hypot(dx, dy) < threshold) {
        return
      }
      start.moved = true
      setDragging(true)
    }
    move(start.position + (horizontal ? dx : dy) / start.distance)
  }

  function keyDown(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.1 : 0.01
    const keys: Record<string, number> = {
      ArrowLeft: position - step,
      ArrowRight: position + step,
      ArrowUp: position - step,
      ArrowDown: position + step,
      Home: 0,
      End: 1,
    }
    if (Object.hasOwn(keys, event.key)) {
      event.preventDefault()
      move(keys[event.key])
    }
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Video position"
      aria-orientation={axis}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position * 100)}
      aria-valuetext={`${Math.round(position * 100)}%`}
      className={styles.crop}
      data-dragging={dragging}
      onLostPointerCapture={() => setDragging(false)}
      onPointerDown={begin}
      onPointerMove={drag}
      onClick={event => {
        if (!event.detail || !grab.current.moved) {
          onTap?.()
        }
      }}
      onKeyDown={keyDown}
    >
      <span key={axis}><Arrow size={16} aria-hidden="true" /> Drag to reframe</span>
    </div>
  )
}
