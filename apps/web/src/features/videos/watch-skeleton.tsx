import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/paths'

export function BackLink({ admin }: { admin: boolean }) {
  const back = admin ? paths.library : paths.channel
  const label = admin ? 'Video library' : 'Public channel'

  return (
    <Link className="back" to={back}>
      <ChevronLeft size={17} />
      {label}
    </Link>
  )
}

export function WatchSkeleton({ admin }: { admin: boolean }) {
  return (
    <main className="watch" aria-label="Loading video" aria-busy="true">
      <BackLink admin={admin} />
      <div className="video-player placeholder" />
      <div className="loading-title" />
      <div className="loading-details" />
    </main>
  )
}
