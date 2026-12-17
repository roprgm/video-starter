// Four RGB corners, stored as 24 hex digits. Only validated colors enter CSS.
export function isPreview(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{24}$/.test(value)
}

export function previewBackground(value?: string) {
  if (!isPreview(value)) {
    return
  }
  const corners = ['top left', 'top right', 'bottom left', 'bottom right']
  return corners
    .map((corner, i) => {
      const color = value.slice(i * 6, i * 6 + 6)
      return `radial-gradient(ellipse at ${corner}, #${color}, transparent 82%)`
    })
    .join(', ')
}
