import { Check, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Popover } from '@/components/ui'
import { VisibilityLabel, access } from '@/components/visibility'
import { visibilities, type Visibility } from '@app/video'

type SearchFieldProps = {
  search: string
  onChange: (value: string) => void
}

export function SearchField({ search, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key === '/' &&
        !document.querySelector('dialog[open]') &&
        event.target !== input.current
      ) {
        event.preventDefault()
        input.current?.focus()
      }
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  return (
    <label className="search">
      <Search size={18} />
      <input
        ref={input}
        placeholder="Search videos"
        aria-label="Search videos"
        type="text"
        value={search}
        onChange={event => onChange(event.target.value)}
      />
      {!search && <kbd>/</kbd>}
      {search && (
        <button aria-label="Clear search" onClick={() => onChange('')}>
          <X size={15} />
        </button>
      )}
    </label>
  )
}

export type Filter = Visibility | 'all'

type VisibilityFilterProps = {
  filter: Filter
  onChange: (value: Filter) => void
}

export function VisibilityFilter({ filter, onChange }: VisibilityFilterProps) {
  const filterName = filter === 'all' ? 'Visibility' : access[filter].name
  const selection = filter === 'all' ? 'All videos' : filterName

  return (
    <Popover
      className="secondary filter"
      label={`Filter by visibility, ${selection}`}
      align="left"
      trigger={
        <>
          <SlidersHorizontal size={16} />
          <span>{filterName}</span>
          <ChevronDown size={15} />
        </>
      }
    >
      <button aria-pressed={filter === 'all'} onClick={() => onChange('all')}>
        All videos
        {filter === 'all' && <Check />}
      </button>
      {visibilities.map(value => (
        <button key={value} aria-pressed={value === filter} onClick={() => onChange(value)}>
          <VisibilityLabel value={value} />
          {value === filter && <Check />}
        </button>
      ))}
    </Popover>
  )
}
