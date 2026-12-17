import { Check, ChevronDown, Globe2, Link2, LockKeyhole } from 'lucide-react'
import { Popover } from './ui'
import { visibilities, type Visibility } from '@app/video'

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
    <span className={`visibility ${value}`}>
      <Icon size={15} />
      {name}
    </span>
  )
}

type VisibilityFieldProps = {
  value: Visibility
  onChange: (value: Visibility) => void
}

export function VisibilityField({ value, onChange }: VisibilityFieldProps) {
  return (
    <div className="field">
      <span>Visibility</span>
      <Popover
        label={`Change visibility, ${access[value].name}`}
        className="field-button"
        align="left"
        trigger={
          <>
            <VisibilityLabel value={value} />
            <ChevronDown size={16} />
          </>
        }
      >
        {visibilities.map(option => (
          <button
            key={option}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            type="button"
          >
            <VisibilityLabel value={option} />
            {option === value && <Check size={16} />}
          </button>
        ))}
      </Popover>
      <small>{access[value].hint}</small>
    </div>
  )
}
