import type { Details, Playlist, PlaylistChange, Video, VideoEdit } from '#video/shared/video.ts'
import { adminPlaylists, adminVideos, publicVideos, type Removal } from '#video/shared/api.ts'
import { api, request } from './http'

export { previewBackground } from '#video/shared/preview.ts'
export { ApiError, message } from './http'
export type EditableVideo = { video: Video; etag: string }

function collection(admin: boolean) {
  return admin ? adminVideos : publicVideos
}

export function videoPath(id: string, admin = false) {
  return `${collection(admin)}/${encodeURIComponent(id)}`
}

export function posterPath(video: Video, admin = false) {
  return `${videoPath(video.id, admin)}/${video.thumbnail?.name ?? 'poster.jpg'}`
}

export function listVideos(admin: boolean, signal: AbortSignal) {
  return api<Video[]>(collection(admin), { signal })
}

export function getVideo(id: string, admin: boolean, signal: AbortSignal) {
  return api<Video>(videoPath(id, admin), { signal })
}

export async function loadEditor(id: string): Promise<EditableVideo> {
  const { data: video, headers } = await request<Video>(videoPath(id, true))
  const etag = headers.get('ETag')
  if (!etag) {
    throw new Error('Could not load the video version. Please try again.')
  }
  return { video, etag }
}

export function updateVideo(id: string, details: VideoEdit, etag: string) {
  return api<Video>(videoPath(id, true), {
    method: 'PATCH',
    body: details,
    headers: { 'If-Match': etag },
  })
}

export function deleteVideo(id: string) {
  return api<Removal>(videoPath(id, true), { method: 'DELETE' })
}

export function stopProcessing(id: string) {
  return api<Removal>(`${videoPath(id, true)}/pending`, { method: 'DELETE' })
}

export function createVideo(fields: Details) {
  return api<{ id: string }>(adminVideos, { method: 'POST', body: fields })
}

export function changePlaylist(change: PlaylistChange) {
  return api<Playlist[]>(adminPlaylists, { method: 'PATCH', body: change })
}
