import { Input, InputClear, InputGroup } from '@ui-sdk/react/input'
import { useShortcut } from '@ui-sdk/react/shortcuts'
import { Search, X } from 'lucide-react'
import { useRef } from 'react'
import { buttonClass } from './button'
import styles from './search-field.module.css'

type SearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
}

export function SearchField({ label, value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)

  useShortcut('/', () => input.current?.focus(), { description: label })

  return (
    <InputGroup className={styles.search}>
      <Search size={18} />
      <Input
        ref={input}
        placeholder={label}
        aria-label={label}
        aria-keyshortcuts="/"
        value={value}
        onValueChange={onChange}
      />
      {!value && <kbd>/</kbd>}
      <InputClear className={buttonClass('plain')} aria-label="Clear search">
        <X size={15} />
      </InputClear>
    </InputGroup>
  )
}
