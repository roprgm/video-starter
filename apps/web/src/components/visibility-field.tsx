import { visibilities, type Visibility } from '@app/video'
import { ChoiceField } from '@/components/ui/field'
import { VisibilityLabel, access } from './visibility'

type VisibilityFieldProps = {
  compact?: boolean
  value: Visibility
  onChange: (value: Visibility) => void
}

export function VisibilityField({ value, onChange, compact }: VisibilityFieldProps) {
  return (
    <ChoiceField
      label="Visibility"
      name="visibility"
      hint={access[value].hint}
      options={visibilities}
      value={value}
      onChange={onChange}
      renderOption={option => <VisibilityLabel value={option} />}
      compact={compact}
    />
  )
}
