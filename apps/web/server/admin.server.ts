import { redirect, type LoaderFunctionArgs } from 'react-router'
import { paths } from '@/paths'
import { runtime } from '#runtime'

export function requireAdmin(args: LoaderFunctionArgs) {
  if (!runtime(args).admin) {
    if (new URL(args.request.url).pathname === paths.library) {
      throw redirect(paths.channel)
    }
    throw Response.json(
      { error: 'Administration is disabled for this deployment.' },
      { status: 403 },
    )
  }
}
