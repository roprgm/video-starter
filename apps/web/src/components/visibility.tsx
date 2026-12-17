import { Globe2, Link2, LockKeyhole } from 'lucide-react'
import { type Visibility } from '@app/video'
import styles from './visibility.module.css'

export const access = {
  public: {
    icon: Globe2,
    name: 'Public',
    hint: 'Anyone can find this video on your channel.',
  },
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
