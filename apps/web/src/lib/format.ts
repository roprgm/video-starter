export function durationLabel(duration: number) {
  const seconds = Math.round(duration)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const prefix = hours ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes
  return `${prefix}:${String(seconds % 60).padStart(2, '0')}`
}

export function fileSize(bytes: number) {
  if (bytes < 100000) {
    return `${Math.round(bytes / 1000)} KB`
  }
  if (bytes >= 1e9) {
    return `${(bytes / 1e9).toFixed(2)} GB`
  }
  return `${(bytes / 1e6).toFixed(1)} MB`
}

export function dateLabel(created: number) {
  return new Date(created).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
