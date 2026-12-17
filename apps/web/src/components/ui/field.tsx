import { Field } from '@base-ui/react/field'
import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import feedback from './feedback.module.css'
import { ChoiceMenu } from './menu'
import styles from './field.module.css'

export { Form } from '@base-ui/react/form'

type TextFieldProps = ComponentProps<'input'> & { label: string; validationMessage?: string }

export function TextField({ label, name, validationMessage, ...input }: TextFieldProps) {
  return (
    <Field.Root name={name} className={styles.field}>
      <Field.Label>{label}</Field.Label>
      <Field.Control className={styles.control} {...input} />
      {validationMessage && (
        <Field.Error role="alert" className={feedback.alert}>
          {validationMessage}
        </Field.Error>
      )}
    </Field.Root>
  )
}

type TextAreaProps = ComponentProps<'textarea'> & { label: string }

export function TextArea({ label, name, ...textarea }: TextAreaProps) {
  return (
    <Field.Root name={name} className={styles.field}>
      <Field.Label>{label}</Field.Label>
      <Field.Control className={styles.control} render={<textarea {...textarea} />} />
    </Field.Root>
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
