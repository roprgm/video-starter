function buildTarget() {
  if (process.env.BUILD_TARGET === 'node') {
    return 'node'
  }
  if (process.env.BUILD_TARGET === 'cloudflare') {
    return 'cloudflare'
  }
  return 'local'
}

export const target = buildTarget()
