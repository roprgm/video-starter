import { editDraft, type Draft } from '@app/video/upload'
import { VisibilityField } from '@/components/visibility-field'
import styles from './review.module.css'

export function Review({ draft }: { draft: Draft }) {
  const { key, name, info, error, heights, visibility } = draft

  function toggle(height: number) {
    const next = heights.includes(height)
      ? heights.filter(value => value !== height)
      : [...heights, height]
    let singleQuality: Draft['singleQuality']
    if (info && next.length === 1) {
      singleQuality = next[0] === info.heights[0] ? 'low' : 'high'
    }
    editDraft(key, { heights: next, singleQuality })
  }

  if (error) {
    return <span className={styles.error} role="alert">{error}</span>
  }
  if (!info) {
    return <span role="status">Checking video locally…</span>
  }
  return (
    <div className={styles.options}>
      <div className={styles.choices} role="group" aria-label={`Resolutions for ${name}`}>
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
      <VisibilityField
        compact
        value={visibility}
        onChange={value => editDraft(key, { visibility: value })}
      />
    </div>
  )
}
