import type { Edits } from '#video/editor/clip.ts'
import type { Publication } from '#video/shared/api.ts'
import type { Video } from '#video/shared/video.ts'

export type Job = {
  base: string
  file: File
  edits?: Edits
  posterTime?: number
  heights: number[]
  resume: boolean
  publication?: Publication
  confirmed: Record<string, string>
}

export type Update =
  | { type: 'confirmed'; name: string; hash: string }
  | { type: 'poster'; blob: Blob }
  | { type: 'playable'; video: Video }
  | { type: 'encoding'; percent: number; heights: number[]; uploaded: number }
  | { type: 'finishing'; percent: number; publication?: Publication }
  | { type: 'done'; video: Video }
  | { type: 'failed'; error: string }
