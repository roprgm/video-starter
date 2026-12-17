import { Field } from '@base-ui/react/field'
import { Select } from '@base-ui/react/select'
import { Check, ChevronDown } from 'lucide-react'
import {
  useRef,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import feedback from './feedback.module.css'
import popup from './popup.module.css'
import styles from './field.module.css'

export { Form } from '@base-ui/react/form'

type FieldValidator = ComponentProps<typeof Field.Root>['validate']

type TextFieldProps = ComponentProps<'input'> & {
  label: string
  validate?: FieldValidator
}

export function TextField({ label, name, validate, ...input }: TextFieldProps) {
  return (
    <Field.Root name={name} validate={validate} className={styles.field}>
      <Field.Label>{label}</Field.Label>
      <Field.Control className={styles.control} {...input} />
      <Field.Error role="alert" className={feedback.alert} />
    </Field.Root>
  )
}

type TextAreaProps = ComponentProps<'textarea'> & {
  label: string
  validate?: FieldValidator
}

export function TextArea({ label, name, validate, ...textarea }: TextAreaProps) {
  return (
    <Field.Root name={name} validate={validate} className={styles.field}>
      <Field.Label>{label}</Field.Label>
      <Field.Control className={styles.control} render={<textarea {...textarea} />} />
      <Field.Error role="alert" className={feedback.alert} />
    </Field.Root>
  )
}

type ChoiceFieldProps<T extends string> = {
  label: string
  name: string
  hint: string
  compact?: boolean
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  renderOption: (value: T) => ReactNode
}

export function ChoiceField<T extends string>({
  label,
  name,
  hint,
  compact,
  options,
  value,
  onChange,
  renderOption,
}: ChoiceFieldProps<T>) {
  const field = compact ? styles.compact : styles.field

  // Base UI waits a frame after mouse down to open. Escape in that frame belongs to the select.
  const opening = useRef<'pending' | 'cancelled' | null>(null)

  function handleMouseDown(event: MouseEvent) {
    if (event.button === 0) {
      opening.current = 'pending'
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape' && opening.current === 'pending') {
      opening.current = 'cancelled'
      event.preventDefault()
      event.stopPropagation()
    }
  }

  function handleOpenChange(open: boolean, details: Select.Root.ChangeEventDetails) {
    if (open && opening.current === 'cancelled') {
      details.cancel()
    }
    opening.current = null
  }

  return (
    <Field.Root name={name} className={field}>
      <Field.Label>{label}</Field.Label>
      <Select.Root
        onOpenChange={handleOpenChange}
        value={value}
        onValueChange={next => next !== null && onChange(next)}
      >
        <Select.Trigger
          className={styles.trigger}
          onMouseDown={handleMouseDown}
          onKeyDown={handleKeyDown}
        >
          <Select.Value className={styles.value}>{renderOption(value)}</Select.Value>
          <Select.Icon className={styles.indicator}>
            <ChevronDown size={16} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner alignItemWithTrigger={false} sideOffset={7} collisionPadding={8}>
            <Select.Popup className={popup.wide}>
              {options.map(option => (
                <Select.Item key={option} value={option} className={popup.item}>
                  <Select.ItemText>{renderOption(option)}</Select.ItemText>
                  <Select.ItemIndicator className={popup.check}>
                    <Check />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Field.Description className={styles.hint}>{hint}</Field.Description>
    </Field.Root>
  )
}
