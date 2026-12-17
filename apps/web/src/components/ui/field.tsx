import { Field, FieldError, FieldLabel } from '@ui-sdk/react/field'
import { Input } from '@ui-sdk/react/input'
import { Textarea } from '@ui-sdk/react/textarea'
import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import feedback from './feedback.module.css'
import { ChoiceMenu } from './menu'
import styles from './field.module.css'

type TextFieldProps = ComponentProps<typeof Input> & { label: string; validationMessage?: string }

export function TextField({ label, validationMessage, ...input }: TextFieldProps) {
  return (
    <Field className={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <Input className={styles.control} {...input} />
      {validationMessage && (
        <FieldError role="alert" className={feedback.alert}>
          {validationMessage}
        </FieldError>
      )}
    </Field>
  )
}

type TextAreaProps = ComponentProps<typeof Textarea> & { label: string }

export function TextArea({ label, ...textarea }: TextAreaProps) {
  return (
    <Field className={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <Textarea className={styles.control} {...textarea} />
    </Field>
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
