import { runtime } from '#runtime'
import type { Route } from './+types/public'
import { PublicHeader } from './header'
import { PageOutlet } from './page-outlet'

export function loader(args: Route.LoaderArgs) {
  return { canManage: runtime(args).admin }
}

export default function PublicSite({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <PublicHeader canManage={loaderData.canManage} />
      <PageOutlet />
    </>
  )
}
