import type { Video } from '#video/shared/video.ts'

export type Job = { base: string; file: File }

export type Update =
  | { type: 'poster'; blob: Blob }
  | { type: 'playable'; video: Video }
  | { type: 'encoding'; percent: number; height: number; uploaded: number }
  | { type: 'finishing' }
  | { type: 'done'; video: Video }
  | { type: 'failed'; error: string }
