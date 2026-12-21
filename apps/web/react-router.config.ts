import type { Config } from '@react-router/dev/config'
import { target } from './build-target.ts'

export default {
  appDirectory: 'src',
  buildDirectory: `build/${target}`,
  ssr: true,
  // @react-router/serve makes the default entry use Node streams, even on Workers.
  future: { unstable_enableNodeReadableStream: target === 'cloudflare' },
  routeDiscovery: { mode: 'initial' },
} satisfies Config
