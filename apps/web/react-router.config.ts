import type { Config } from '@react-router/dev/config'
import { workerBuild } from './build-target'

export default {
  appDirectory: 'src',
  buildDirectory: workerBuild ? 'build/cloudflare' : 'build/local',
  ssr: true,
  routeDiscovery: { mode: 'initial' },
} satisfies Config
