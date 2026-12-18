import type { Playlist, PlaylistChange, Video } from '#video/shared/video.ts'
import { problem } from './problem.ts'
import type { Storage } from './storage.ts'

const key = 'library/playlists.json'

async function read(storage: Storage) {
  const object = await storage.get(key)
  const playlists: Playlist[] = object ? await object.json() : []
  return { playlists, etag: object?.headers.get('etag') ?? undefined }
}

export async function listPlaylists(storage: Storage) {
  return (await read(storage)).playlists
}

function conflict() {
  return problem(409, 'The library changed. Reload the page before trying again.')
}

function nameFor(name: string, playlists: Playlist[], id?: string) {
  if (typeof name !== 'string' || !name.trim() || name.length > 80) {
    throw problem(400, 'Enter a playlist name of up to 80 characters.')
  }
  const normalized = name.trim().toLowerCase()
  if (playlists.some(list => list.id !== id && list.name.toLowerCase() === normalized)) {
    throw problem(400, 'A playlist with this name already exists.')
  }
  return name.trim()
}

function checkedIds(ids: string[], available: Set<string>) {
  if (!Array.isArray(ids) || !ids.every(id => available.has(id))) {
    throw problem(400, 'One or more videos are unavailable. Reload the library.')
  }
  return [...new Set(ids)]
}

function applyChange(playlists: Playlist[], change: PlaylistChange, available: Set<string>) {
  const version = crypto.randomUUID()
  if (change?.type === 'create') {
    playlists.push({
      id: crypto.randomUUID(),
      version,
      name: nameFor(change.name, playlists),
      videoIds: checkedIds(change.videoIds, available),
    })
    return
  }

  const list = playlists.find(item => item.id === change?.id)
  if (!list || list.version !== change.version) {
    throw conflict()
  }
  list.version = version
  switch (change.type) {
    case 'delete':
      playlists.splice(playlists.indexOf(list), 1)
      return
    case 'rename':
      list.name = nameFor(change.name, playlists, list.id)
      return
    case 'add':
      list.videoIds = [...new Set([...list.videoIds, ...checkedIds(change.videoIds, available)])]
      return
    case 'remove': {
      const removed = new Set(checkedIds(change.videoIds, new Set(list.videoIds)))
      list.videoIds = list.videoIds.filter(id => !removed.has(id))
      return
    }
    case 'order': {
      const order = checkedIds(change.videoIds, new Set(list.videoIds))
      if (order.length !== list.videoIds.length) {
        throw conflict()
      }
      list.videoIds = order
      return
    }
    default:
      throw problem(400, 'Invalid playlist change.')
  }
}

export async function changePlaylist(
  storage: Storage,
  listVideos: () => Promise<Video[]>,
  change: PlaylistChange,
) {
  const { playlists, etag } = await read(storage)
  const videos = await listVideos()
  const available = new Set(videos.map(video => video.id))
  // Deleted IDs never return. Compact all lists on the next write.
  for (const list of playlists) {
    list.videoIds = list.videoIds.filter(id => available.has(id))
  }
  applyChange(playlists, change, available)
  if (!(await storage.putJson(key, JSON.stringify(playlists), etag))) {
    throw conflict()
  }
  return playlists
}
