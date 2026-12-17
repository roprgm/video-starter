import type { Video } from './video.ts'

export const publicVideos = '/api/videos'
export const adminVideos = '/api/admin/videos'

export type Publication = {
  layer: number
  height: number
  duration: number
  segments: number
  sheets: number
  preview?: string
  more: boolean
}

export type UploadTarget = { url: string; type: string }
export type Removal = { deleted: true } | { stopped: true; video: Video }

export type UploadState = {
  video: Video
  master: string
  objects: Record<string, number>
}
