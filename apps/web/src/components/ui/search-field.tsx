import { Search, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from './button'
import { hasOpenModal } from './modal-state'
import styles from './search-field.module.css'

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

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
      if (isEditableTarget(event.target) || hasOpenModal()) {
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
      <input
        ref={input}
        className={styles.input}
        placeholder={label}
        aria-label={label}
        aria-keyshortcuts="/"
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {!value && <kbd className={styles.shortcut}>/</kbd>}
      {value && (
        <Button
          variant="plain"
          className={styles.clear}
          aria-label="Clear search"
          onClick={clear}
        >
          <X size={15} />
        </Button>
      )}
    </div>
  )
}
