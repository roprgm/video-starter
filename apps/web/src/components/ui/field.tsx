import { Field } from '@base-ui/react/field'
import { ChevronDown } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'
import feedback from './feedback.module.css'
import { ChoiceMenu } from './menu'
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
      <small id={hintId} className={styles.hint}>
        {hint}
      </small>
    </div>
  )
}
