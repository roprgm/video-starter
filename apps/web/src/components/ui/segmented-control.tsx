import { Radio } from '@base-ui/react/radio'
import { RadioGroup as Group } from '@base-ui/react/radio-group'
import type { ReactNode } from 'react'
import styles from './segmented-control.module.css'

type SegmentedControlProps<T extends string> = {
  label: string
  options: readonly { value: T; label: string; icon: ReactNode }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <Group
      className={styles.control}
      aria-label={label}
      value={value}
      onValueChange={onChange}
    >
      {options.map(option => (
        <Radio.Root
          className={styles.item}
          key={option.value}
          value={option.value}
          aria-label={option.label}
        >
          {option.icon}
        </Radio.Root>
      ))}
    </Group>
  )
}
