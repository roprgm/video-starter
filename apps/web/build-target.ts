export const workerBuild =
  process.env.BUILD_TARGET === 'cloudflare' || process.env.WORKERS_CI === '1'
