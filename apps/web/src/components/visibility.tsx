import { Globe2, Link2, LockKeyhole } from 'lucide-react'
import { visibilities, type Visibility } from '@app/video'
import { ChoiceField } from '@/components/ui/field'
import styles from './visibility.module.css'

export const access = {
  public: { icon: Globe2, name: 'Public', hint: 'Anyone can find this video on your channel.' },
  unlisted: { icon: Link2, name: 'Unlisted', hint: 'Only people with the link can watch.' },
  private: {
    icon: LockKeyhole,
    name: 'Private',
    hint: 'Library only. Viewer sign-in is not available yet.',
  },
}

export function VisibilityLabel({ value }: { value: Visibility }) {
  const { icon: Icon, name } = access[value]

  return (
    <span className={`${styles.visibility} ${styles[value]}`}>
      <Icon size={15} />
      {name}
    </span>
  )
}

type VisibilityFieldProps = {
  inline?: boolean
  value: Visibility
  onChange: (value: Visibility) => void
}

export function VisibilityField({ value, onChange, inline }: VisibilityFieldProps) {
  return (
    <ChoiceField
      label="Visibility"
      buttonLabel={`Change visibility, ${access[value].name}`}
      hint={access[value].hint}
      options={visibilities}
      value={value}
      onChange={onChange}
      renderOption={option => <VisibilityLabel value={option} />}
      inline={inline}
    />
  )
}
