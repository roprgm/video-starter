import { Crop, RotateCw, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { aspects, framing, type Edits, type Size } from '@app/video/editor'
import { Button } from '@/components/ui/button'
import styles from './framing.module.css'

export type Composition = { source: Size; edits: Edits }

export function FramedMedia({ source, edits, children }: Composition & { children: ReactNode }) {
  const { crop, rotate, centerX, centerY } = framing(source, edits)
  const ratio = crop.width / crop.height
  return (
    <div
      className={styles.viewport}
      style={{ width: `min(100cqw, ${ratio * 100}cqh)`, aspectRatio: ratio }}
    >
      <div
        className={styles.source}
        style={{
          width: `${100 * source.width / crop.width}%`,
          height: `${100 * source.height / crop.height}%`,
          left: `${100 * centerX / crop.width}%`,
          top: `${100 * centerY / crop.height}%`,
          transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  )
}

type Controls = Composition & {
  change: (edits: Edits) => void
  reset: () => void
}

export function FramingControls({ source, edits, change, reset }: Controls) {
  const { crop, movable, horizontal } = framing(source, edits)
  const axis = horizontal ? 'Horizontal position' : 'Vertical position'
  const rotation = (edits.rotate + 90) % 360 as Edits['rotate']
  return (
    <div className={styles.tools}>
      <div className={styles.heading}>
        <Crop size={15} /> Crop
        <span>{crop.width} × {crop.height}</span>
        <Button
          variant="plain"
          aria-label="Rotate clockwise"
          title="Rotate clockwise"
          onClick={() => change({ ...edits, rotate: rotation, position: 0.5 })}
        >
          <RotateCw size={15} /> {edits.rotate}°
        </Button>
        <Button variant="plain" title="Reset crop, rotation and trim" onClick={reset}>
          <Undo2 size={15} /> Reset
        </Button>
      </div>
      <div className={styles.aspects} role="group" aria-label="Crop ratio">
        {aspects.map(aspect => (
          <Button
            key={aspect}
            variant="plain"
            aria-pressed={aspect === edits.aspect}
            onClick={() => change({ ...edits, aspect, position: 0.5 })}
          >
            {aspect}
          </Button>
        ))}
      </div>
      <label className={styles.position}>
        Position
        <input
          type="range"
          aria-label={axis}
          disabled={!movable}
          value={Math.round(edits.position * 100)}
          onChange={event => change({ ...edits, position: event.target.valueAsNumber / 100 })}
        />
      </label>
    </div>
  )
}
