import { Crop, RotateCw, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { aspects, framing, type Edits, type Size } from '@app/video/editor'
import { Button } from '@/components/ui/button'
import { CropArea } from './crop-area'
import styles from './framing.module.css'

type Composition = { source: Size; edits: Edits }

type MediaProps = Composition & {
  children: ReactNode
  onPosition?: (position: number) => void
  onTap?: () => void
}

export function FramedMedia({ source, edits, children, onPosition, onTap }: MediaProps) {
  const { crop, rotate, centerX, centerY, horizontal, travel } = framing(source, edits)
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
      {onPosition && travel > 0.01 && (
        <CropArea
          horizontal={horizontal}
          travel={travel}
          position={1 - edits.position}
          change={value => onPosition(1 - value)}
          onTap={onTap}
        />
      )}
    </div>
  )
}

type Controls = Composition & {
  change: (edits: Edits) => void
  reset: () => void
}

export function FramingControls({ source, edits, change, reset }: Controls) {
  const { crop } = framing(source, edits)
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
    </div>
  )
}
