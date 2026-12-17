import { runtime } from '#runtime'
import type { Route } from './+types/public'
import { PageOutlet } from './page-outlet'
import { Header } from './header'

export function loader(args: Route.LoaderArgs) {
  return { canManage: runtime(args).admin }
}

export default function PublicSite({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <Header admin={false} canManage={loaderData.canManage} />
      <PageOutlet />
    </>
  )
}
