import type { Config } from '@react-router/dev/config'

export default {
  appDirectory: 'src',
  buildDirectory:
    process.env.BUILD_TARGET === 'cloudflare' ? 'build/cloudflare' : 'build/local',
  ssr: true,
  routeDiscovery: { mode: 'initial' },
} satisfies Config
