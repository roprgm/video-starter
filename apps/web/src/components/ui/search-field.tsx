import { Input } from '@base-ui/react/input'
import { Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from './button'
import styles from './search-field.module.css'

type SearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const modified = event.ctrlKey || event.metaKey || event.altKey
      if (event.key !== '/' || modified || event.defaultPrevented) {
        return
      }
      const editing = document.activeElement?.closest('input, textarea, [contenteditable]')
      if (editing || document.querySelector(':modal, [role=dialog]')) {
        return
      }
      event.preventDefault()
      input.current?.focus()
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function clear() {
    onChange('')
    input.current?.focus()
  }

  return (
    <div className={styles.search}>
      <Search size={18} />
      <Input
        ref={input}
        placeholder={label}
        aria-label={label}
        aria-keyshortcuts="/"
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {!value && <kbd>/</kbd>}
      {value && (
        <Button variant="plain" aria-label="Clear search" onClick={clear}>
          <X size={15} />
        </Button>
      )}
    </div>
  )
}
