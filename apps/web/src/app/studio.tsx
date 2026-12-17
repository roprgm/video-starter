import { Notifications } from '@/components/ui/feedback'
import { requireAdmin } from '#server/admin.server.ts'
import type { Route } from './+types/studio'
import { PageOutlet } from './page-outlet'
import { StudioHeader } from './studio-header'

export const middleware: Route.MiddlewareFunction[] = [requireAdmin]

export default function Studio() {
  return (
    <>
      <title>Video Studio</title>
      <StudioHeader />
      <PageOutlet />
      <Notifications />
    </>
  )
}
