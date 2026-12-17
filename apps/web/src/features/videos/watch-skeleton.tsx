import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/paths'
import styles from './watch.module.css'

export function BackLink({ admin }: { admin: boolean }) {
  const back = admin ? paths.library : paths.channel
  const label = admin ? 'Video library' : 'Public channel'

  return (
    <Link className={styles.back} to={back}>
      <ChevronLeft size={17} />
      {label}
    </Link>
  )
}

export function WatchSkeleton({ admin }: { admin: boolean }) {
  return (
    <main className={styles.watch} aria-label="Loading video" aria-busy="true">
      <BackLink admin={admin} />
      <div className={styles.placeholder} />
      <div className={styles.loadingTitle} />
      <div className={styles.loadingDetails} />
    </main>
  )
}
