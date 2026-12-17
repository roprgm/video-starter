import { Activity } from 'react'
import { matchPath, Outlet, useLocation, useNavigation } from 'react-router'
import { WatchSkeleton } from '@/features/videos/watch-skeleton'
import { paths } from '@/paths'

export function PageOutlet() {
  const { pathname } = useLocation()
  const { location } = useNavigation()

  // Hiding a mounted player tears down its media source, even if navigation is canceled.
  if (matchPath(paths.video, pathname) || matchPath(paths.watch, pathname)) {
    return <Outlet />
  }

  const path = location?.pathname
  const admin = Boolean(path && matchPath(paths.video, path))
  const loading = admin || Boolean(path && matchPath(paths.watch, path))
  const mode = loading ? 'hidden' : 'visible'

  return (
    <>
      {loading && <WatchSkeleton admin={admin} />}
      <Activity mode={mode}>
        <Outlet />
      </Activity>
    </>
  )
}
