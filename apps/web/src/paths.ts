import { href } from 'react-router'

export const paths = {
  library: '/',
  uploads: '/uploads',
  video: '/videos/:id',
  channel: '/channel',
  watch: '/watch/:id',
} as const

export function watchPath(id: string, admin = false) {
  return href(admin ? paths.video : paths.watch, { id })
}
