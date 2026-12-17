import {
  SegmentedControl as Group,
  SegmentedControlItem as Item,
} from '@ui-sdk/react/segmented-control'
import type { ReactNode } from 'react'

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
  return (
    <Group
      className={className}
      aria-label={label}
      value={value}
      onValueChange={next => next !== null && onChange(next)}
    >
      {options.map(option => (
        <Item key={option.value} value={option.value} aria-label={option.label}>
          {option.icon}
        </Item>
      ))}
    </Group>
  )
}
