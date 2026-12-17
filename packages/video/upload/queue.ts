import { createVideo, deleteVideo, stopProcessing, videoPath } from '#video/client/videos.ts'
import { message, retry } from '#video/client/http.ts'
import type { Video, Visibility } from '#video/shared/video.ts'
import type { Job, Update } from './messages'

type Stop = { type: 'cancel' | 'keep' } | Extract<Update, { type: 'failed' }>

export type Entry = {
  key: string
  id?: string
  title: string
  file: File
  visibility: Visibility
  preview?: string
  playable?: Video
  update:
    | Update
    | { type: 'waiting' | 'starting' }
    | { type: 'stopping' | 'stop-failed'; action: Stop }
}

type ActiveJob = { key: string; worker?: Worker }
const listeners = new Set<() => void>()
let queue: Entry[] = []
let active: ActiveJob | undefined
let revision = 0

export function inProgress({ update }: Entry) {
  return update.type !== 'done' && update.type !== 'failed'
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getQueue(): readonly Entry[] {
  return queue
}

export function getActiveCount() {
  return queue.filter(inProgress).length
}

export function getPublicationRevision() {
  return revision
}

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

// An edit or deletion also supersedes any reads started before it was saved.
export function invalidateVideos() {
  revision++
  notify()
}

function protectUpload(event: BeforeUnloadEvent) {
  event.preventDefault()
}

function publish(entries: Entry[]) {
  queue = entries
  if (queue.some(inProgress)) {
    window.addEventListener('beforeunload', protectUpload)
  } else {
    window.removeEventListener('beforeunload', protectUpload)
  }
  notify()
}

function updateEntry(key: string, patch: Partial<Entry>) {
  publish(
    queue.map(entry => {
      if (entry.key === key) {
        return { ...entry, ...patch }
      }
      return entry
    }),
  )
}

function clearPreview(key: string) {
  const preview = queue.find(entry => entry.key === key)?.preview
  if (preview) {
    URL.revokeObjectURL(preview)
  }
}

function dismiss(key: string) {
  clearPreview(key)
  publish(queue.filter(entry => entry.key !== key))
}

async function stop(key: string, id: string, action: Stop) {
  updateEntry(key, { id, update: { type: 'stopping', action } })
  const removeVideo = action.type === 'cancel' ? deleteVideo : stopProcessing
  try {
    const result = await retry(() => removeVideo(id))
    const video = 'video' in result ? result.video : undefined
    revision++
    if (action.type === 'failed') {
      updateEntry(key, { playable: video, update: action })
    } else if ('deleted' in result && result.deleted) {
      dismiss(key)
    } else if (action.type === 'keep' && video) {
      updateEntry(key, { playable: video, update: { type: 'done', video } })
    } else {
      throw new Error('Unconfirmed cancellation.')
    }
  } catch {
    updateEntry(key, { update: { type: 'stop-failed', action } })
  }
}

function release() {
  active?.worker?.terminate()
  active = undefined
}

async function startNext() {
  const entry = queue.find(item => item.update.type === 'waiting')
  if (active || !entry) {
    return
  }
  const { key, title, visibility, file } = entry
  const job: ActiveJob = { key }
  active = job
  let id: string | undefined
  updateEntry(key, { update: { type: 'starting' } })

  function handle(update: Update) {
    if (active !== job) {
      return
    }
    if (update.type === 'poster') {
      updateEntry(key, { preview: URL.createObjectURL(update.blob) })
      return
    }
    if (update.type === 'failed' && id) {
      void stop(key, id, update)
    } else if (update.type === 'playable' || update.type === 'done') {
      revision++
      updateEntry(key, { playable: update.video, update })
    } else {
      updateEntry(key, { update })
    }
    if (update.type === 'done' || update.type === 'failed') {
      release()
      void startNext()
    }
  }

  try {
    if (!window.isSecureContext || !('VideoEncoder' in window)) {
      throw new Error('Video encoding needs desktop Chrome on HTTPS or localhost.')
    }
    const created = await createVideo({ title, description: '', visibility })
    id = created.id
    if (active !== job) {
      void stop(key, id, { type: 'cancel' })
      return
    }
    updateEntry(key, { id })
    const worker = new Worker(new URL('./processing/encode.worker.ts', import.meta.url), {
      type: 'module',
    })
    job.worker = worker
    worker.onmessage = ({ data }: MessageEvent<Update>) => handle(data)
    worker.onerror = event =>
      handle({ type: 'failed', error: event.message || 'Video worker could not start.' })
    worker.postMessage({ base: videoPath(id, true), file } satisfies Job)
  } catch (reason) {
    if (active !== job) {
      // Creation failed before any worker could upload or publish media.
      dismiss(key)
      return
    }
    handle({ type: 'failed', error: message(reason) })
  }
}

export function enqueue(files: FileList | readonly File[], visibility: Visibility = 'private') {
  const entries = Array.from(files, (file): Entry => ({
    file,
    visibility,
    key: crypto.randomUUID(),
    title:
      file.name
        .replace(/\.[^.]+$/, '')
        .trim()
        .slice(0, 150) || 'Untitled video',
    update: { type: 'waiting' },
  }))
  publish([...queue, ...entries])
  void startNext()
}

export function remove(key: string, mode: 'keep' | 'cancel' = 'cancel') {
  const entry = queue.find(item => item.key === key)
  if (!entry || entry.update.type === 'stopping') {
    return
  }
  if (entry.update.type === 'stop-failed' && entry.id) {
    void stop(key, entry.id, entry.update.action)
    return
  }
  if (key !== active?.key) {
    dismiss(key)
    return
  }
  release()
  const action: Stop = { type: mode }
  if (entry.id) {
    void stop(key, entry.id, action)
  } else {
    updateEntry(key, { update: { type: 'stopping', action } })
  }
  void startNext()
}

export function forgetVideo(id: string) {
  const entry = queue.find(item => item.id === id)
  if (entry) {
    if (entry.key === active?.key) {
      release()
    }
    dismiss(entry.key)
    void startNext()
  }
}

export function retryEntry(key: string) {
  clearPreview(key)
  updateEntry(key, { id: undefined, preview: undefined, update: { type: 'waiting' } })
  void startNext()
}
