import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/paths'
import { Brand } from './brand'
import styles from './header.module.css'

export function PublicHeader({ canManage }: { canManage: boolean }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Brand home={paths.channel} />
        {canManage && (
          <Link className={styles.channelLink} to={paths.library}>
            Video library
            <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </header>
  )
}
