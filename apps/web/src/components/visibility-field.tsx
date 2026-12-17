import { visibilities, type Visibility } from '@app/video'
import { ChoiceField } from '@/components/ui/field'
import { VisibilityLabel, access } from './visibility'

type VisibilityFieldProps = {
  inline?: boolean
  value: Visibility
  onChange: (value: Visibility) => void
}

export function VisibilityField({ value, onChange, inline }: VisibilityFieldProps) {
  return (
    <ChoiceField
      label="Visibility"
      name="visibility"
      hint={access[value].hint}
      options={visibilities}
      value={value}
      onChange={onChange}
      renderOption={option => <VisibilityLabel value={option} />}
      inline={inline}
    />
  )
}
