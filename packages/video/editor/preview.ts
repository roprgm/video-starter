import { framing, type Edits, type Size } from './clip'

export async function queuePreview(source: Size, edits: Edits, url: string) {
  const { rotate, crop, movable, centerX, centerY } = framing(source, edits)
  if (!rotate && !movable) {
    return url
  }
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 480 / Math.max(crop.width, crop.height))
  canvas.width = Math.max(1, Math.round(crop.width * scale))
  canvas.height = Math.max(1, Math.round(crop.height * scale))
  const context = canvas.getContext('2d')!
  context.scale(canvas.width / crop.width, canvas.height / crop.height)
  context.translate(centerX, centerY)
  context.rotate(rotate * Math.PI / 180)
  context.drawImage(image, -source.width / 2, -source.height / 2, source.width, source.height)
  return canvas.toDataURL('image/jpeg', 0.85)
}
