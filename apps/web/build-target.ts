function buildTarget() {
  if (process.env.BUILD_TARGET === 'node') {
    return 'node'
  }
  if (process.env.BUILD_TARGET === 'cloudflare' || process.env.WORKERS_CI === '1') {
    return 'cloudflare'
  }
  return 'local'
}

export const target = buildTarget()
