import { Radio } from '@base-ui/react/radio'
import { RadioGroup as Group } from '@base-ui/react/radio-group'
import type { ReactNode } from 'react'
import styles from './segmented-control.module.css'

type SegmentedControlProps<T extends string> = {
  className?: string
  label: string
  options: readonly { value: T; label: string; icon: ReactNode }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({
  className,
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const groupClass = className ? `${styles.group} ${className}` : styles.group

  return (
    <Group
      className={groupClass}
      aria-label={label}
      value={value}
      onValueChange={onChange}
    >
      {options.map(option => (
        <Radio.Root
          key={option.value}
          className={styles.option}
          value={option.value}
          aria-label={option.label}
        >
          {option.icon}
        </Radio.Root>
      ))}
    </Group>
  )
}
