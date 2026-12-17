import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/paths'
import { runtime } from '#runtime'
import type { Route } from './+types/public'
import { PageOutlet } from './page-outlet'
import { Header } from './header'
import styles from './header.module.css'

export function loader(args: Route.LoaderArgs) {
  return { canManage: runtime(args).admin }
}

export default function PublicSite({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <Header home={paths.channel}>
        {loaderData.canManage && (
          <Link className={styles.channelLink} to={paths.library}>
            Video library
            <ArrowUpRight size={16} />
          </Link>
        )}
      </Header>
      <PageOutlet />
    </>
  )
}
