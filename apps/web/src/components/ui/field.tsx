import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Alert } from './feedback'
import { ChoiceMenu } from './menu'
import styles from './field.module.css'

type TextFieldProps = ComponentProps<'input'> & { label: string; error?: string }

export function TextField({ label, error, ...input }: TextFieldProps) {
  const errorId = useId()
  const description = error ? errorId : undefined

  return (
    <div className={styles.field}>
      <label className={styles.field}>
        {label}
        <input
          className={styles.control}
          aria-invalid={!!error}
          aria-describedby={description}
          {...input}
        />
      </label>
      {error && <Alert id={errorId}>{error}</Alert>}
    </div>
  )
}

type TextAreaProps = ComponentProps<'textarea'> & { label: string }

export function TextArea({ label, ...textarea }: TextAreaProps) {
  return (
    <label className={styles.field}>
      {label}
      <textarea className={styles.control} {...textarea} />
    </label>
  )
}

type ChoiceFieldProps<T extends string> = {
  label: string
  buttonLabel: string
  hint: string
  inline?: boolean
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  renderOption: (value: T) => ReactNode
}

export function ChoiceField<T extends string>({
  label,
  buttonLabel,
  hint,
  inline,
  ...choices
}: ChoiceFieldProps<T>) {
  const hintId = useId()
  const field = inline ? styles.inline : styles.field

  return (
    <div className={field}>
      <span>{label}</span>
      <ChoiceMenu
        {...choices}
        label={buttonLabel}
        describedBy={hintId}
        className={styles.trigger}
        matchWidth
        trigger={
          <>
            {choices.renderOption(choices.value)}
            <ChevronDown size={16} />
          </>
        }
      />
      <small id={hintId}>{hint}</small>
    </div>
  )
}
