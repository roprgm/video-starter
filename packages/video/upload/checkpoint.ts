import type { Edits } from '#video/editor/clip.ts'
import type { Publication } from '#video/shared/api.ts'
import type { Visibility } from '#video/shared/video.ts'

export type Checkpoint = {
  key: string
  id?: string
  title: string
  description?: string
  visibility: Visibility
  name: string
  size: number
  percent: number
  edits?: Edits
  posterTime?: number
  heights: number[]
  sourceSample: string
  publication?: Publication
  confirmed: Record<string, string>
}

const key = 'video-queue-v2'

export function restore(): Checkpoint[] {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? '[]').filter(
      (item: Checkpoint) =>
        item.key && item.name && item.confirmed && Number.isFinite(item.size),
    )
  } catch {
    return []
  }
}

export function persist(entries: Checkpoint[]) {
  try {
    if (!entries.length) {
      sessionStorage.removeItem(key)
      return
    }
    sessionStorage.setItem(key, JSON.stringify(entries))
  } catch {
    // Never restore a stale queue after running out of browser storage.
    try {
      sessionStorage.removeItem(key)
    } catch {
      // Storage is disabled. The in-memory queue still works.
    }
  }
}

export async function digest(buffer: ArrayBuffer) {
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

// A small re-selection guard, not a content identifier.
export async function sourceSample(file: File) {
  const offsets = [0, Math.floor(file.size / 2), Math.max(0, file.size - 128)]
  const samples = await Promise.all(
    offsets.map(async offset => {
      const bytes = await file.slice(offset, offset + 128).arrayBuffer()
      return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    }),
  )
  return samples.join('.')
}
