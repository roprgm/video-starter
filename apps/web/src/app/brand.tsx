import { Link } from 'react-router'
import styles from './header.module.css'
import { icon } from './icon'

export function Brand({ home }: { home: string }) {
  return (
    <Link to={home} className={styles.brand}>
      <img src={icon} alt="" />
      Video Studio
    </Link>
  )
}
