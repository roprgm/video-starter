import type { LoaderFunctionArgs } from 'react-router'
import { runtime } from '#runtime'

export function requireAdmin(args: LoaderFunctionArgs) {
  if (!runtime(args).admin) {
    throw Response.json(
      { error: 'Administration is disabled for this deployment.' },
      { status: 403 },
    )
  }
}
