import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import { visibilities, type Visibility } from '@app/video'
import { ChoiceMenu } from '@/components/ui/menu'
import { VisibilityLabel, access } from '@/components/visibility'
import styles from './library.module.css'

const filters = ['all', ...visibilities] as const

export type Filter = Visibility | 'all'

type VisibilityFilterProps = {
  filter: Filter
  onChange: (value: Filter) => void
}

function renderFilter(value: Filter) {
  if (value === 'all') {
    return 'All videos'
  }
  return <VisibilityLabel value={value} />
}

export function VisibilityFilter({ filter, onChange }: VisibilityFilterProps) {
  const filterName = filter === 'all' ? 'Visibility' : access[filter].name
  const selection = filter === 'all' ? 'All videos' : filterName

  return (
    <ChoiceMenu
      variant="secondary"
      className={styles.filter}
      options={filters}
      value={filter}
      onChange={onChange}
      renderOption={renderFilter}
      label={`Filter by visibility, ${selection}`}
      align="start"
      trigger={
        <>
          <SlidersHorizontal size={16} />
          <span className={styles.label}>{filterName}</span>
          <ChevronDown className={styles.indicator} size={15} />
        </>
      }
    />
  )
}
