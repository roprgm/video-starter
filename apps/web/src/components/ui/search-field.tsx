import { ArrowLeft, Search, X } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Button } from './button'
import styles from './search-field.module.css'

type SearchFieldProps = {
  shortcutEnabled: boolean
  label: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ shortcutEnabled, label, value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!shortcutEnabled) {
      return
    }

    function focusSearch(event: KeyboardEvent) {
      const modified = event.ctrlKey || event.metaKey || event.altKey
      if (event.key !== '/' || modified || event.defaultPrevented) {
        return
      }
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      input.current?.focus()
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [shortcutEnabled])

  function clear() {
    onChange('')
    input.current?.focus()
  }

  function finish(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.currentTarget.blur()
    }
  }

  return (
    <div className={styles.search}>
      <Search className={styles.icon} size={18} />
      <Button
        className={styles.back}
        variant="plain"
        aria-label="Close search"
        onClick={event => event.currentTarget.blur()}
      >
        <ArrowLeft size={18} />
      </Button>
      <input
        className={styles.input}
        ref={input}
        placeholder="Search"
        enterKeyHint="search"
        onKeyDown={finish}
        aria-label={label}
        aria-keyshortcuts="/"
        value={value}
        onChange={event => onChange(event.target.value)}
      />
      {!value && <kbd className={styles.key}>/</kbd>}
      {value && (
        <Button
          className={styles.clear}
          variant="plain"
          aria-label="Clear search"
          onClick={clear}
        >
          <X size={15} />
        </Button>
      )}
    </div>
  )
}
