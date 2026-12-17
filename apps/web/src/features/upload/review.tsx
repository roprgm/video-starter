import { CircleCheck, FileVideo, X } from 'lucide-react'
import type { Analysis } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { durationLabel, fileSize } from '@/lib/format'
import styles from './review.module.css'

export type Draft = {
  key: string
  file: File
  info?: Analysis
  error?: string
  heights: number[]
}

type ReviewProps = {
  draft: Draft
  remove: () => void
  change: (heights: number[]) => void
}

export function Review({ draft, remove, change }: ReviewProps) {
  const { file, info, error, heights } = draft
  const duration = info?.duration && durationLabel(info.duration)

  function toggle(height: number) {
    if (heights.includes(height)) {
      change(heights.filter(value => value !== height))
    } else {
      change([...heights, height])
    }
  }

  return (
    <li className={styles.row}>
      <div className={styles.preview}>
        {info && <img alt="" src={info.preview} />}
        {!info && <FileVideo size={24} />}
      </div>
      <div className={styles.details}>
        <strong title={file.name}>{file.name}</strong>
        <div className={styles.metadata}>
          <span>{fileSize(file.size)}</span>
          {info && (
            <span>
              {info.width} × {info.height}
            </span>
          )}
          {duration && <span>{duration}</span>}
        </div>
      </div>
      <Button variant="icon" aria-label={`Remove ${file.name}`} onClick={remove}>
        <X size={18} />
      </Button>
      <div className={styles.options}>
        {!info && !error && <span role="status">Checking video locally…</span>}
        {error && (
          <span className={styles.error} role="alert">
            {error}
          </span>
        )}
        {info && (
          <div
            className={styles.choices}
            role="group"
            aria-label={`Resolutions for ${file.name}`}
          >
            {heights.length > 0 && (
              <span className={styles.valid}>
                <CircleCheck size={15} /> Compatible
              </span>
            )}
            {!heights.length && (
              <span role="alert" className={styles.error}>
                Select a resolution
              </span>
            )}
            {info.heights.map(height => (
              <label key={height}>
                <input
                  type="checkbox"
                  checked={heights.includes(height)}
                  disabled={info.heights.length === 1}
                  onChange={() => toggle(height)}
                />
                {height}p
              </label>
            ))}
          </div>
        )}
      </div>
    </li>
  )
}
