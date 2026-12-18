import type { Config } from '@react-router/dev/config'
import { target } from './build-target.ts'

export default {
  appDirectory: 'src',
  buildDirectory: `build/${target}`,
  ssr: true,
  routeDiscovery: { mode: 'initial' },
} satisfies Config
