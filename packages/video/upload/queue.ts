import { createVideo, deleteVideo, stopProcessing, videoPath } from '#video/client/videos.ts'
import { message, retry } from '#video/client/http.ts'
import { sourceSample, persist, restore, type Checkpoint } from './checkpoint'
import type { Video, Visibility } from '#video/shared/video.ts'
import type { Job, Update } from './messages'

type Stop = { type: 'cancel' | 'keep' }

export type Entry = Checkpoint & {
  file?: File
  preview?: string
  playable?: Video
  update:
    | Update
    | { type: 'waiting' | 'starting' | 'paused' }
    | { type: 'stopping' | 'stop-failed'; action: Stop }
}

export type Draft = {
  key: string
  file: File
  name: string
  title: string
  description: string
  size: number
  visibility: Visibility
  heights: number[]
  preview?: string
  posterTime?: number
  info?: Analysis
  error?: string
}

export type QueueItem = Draft | Entry

export function isDraft(item: QueueItem): item is Draft {
  return !('update' in item)
}

function submitted(item: QueueItem): item is Entry {
  return !isDraft(item)
}

type ActiveJob = { key: string; worker?: Worker }
const listeners = new Set<() => void>()
let queue: QueueItem[] = []
let active: ActiveJob | undefined
let revision = 0

export function inProgress({ update }: Entry) {
  return !['done', 'failed', 'paused'].includes(update.type)
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getQueue(): readonly QueueItem[] {
  return queue
}

export function getActiveCount() {
  return queue.filter(submitted).filter(inProgress).length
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

function publish(items: QueueItem[]) {
  queue = items
  const entries = items.filter(submitted)
  const pending = entries.filter(
    entry => !['done', 'stopping', 'stop-failed'].includes(entry.update.type),
  )
  persist(pending.map(({ file, preview, playable, update, ...checkpoint }) => checkpoint))
  if (entries.some(inProgress)) {
    window.addEventListener('beforeunload', protectUpload)
  } else {
    window.removeEventListener('beforeunload', protectUpload)
  }
  notify()
}

function updateEntry(key: string, patch: Partial<Entry>) {
  publish(
    queue.map(entry => {
      if (entry.key === key && submitted(entry)) {
        return { ...entry, ...patch }
      }
      return entry
    }),
  )
}

function clearPreview(key: string) {
  const preview = queue.find(entry => entry.key === key)?.preview
  if (preview?.startsWith('blob:')) {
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
    if ('deleted' in result && result.deleted) {
      dismiss(key)
    } else if (action.type === 'keep' && video) {
      updateEntry(key, { playable: video, percent: 100, update: { type: 'done', video } })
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
  const entry = queue.find((item): item is Entry => submitted(item) && item.update.type === 'waiting')
  if (active || !entry) {
    return
  }
  const { key, title, visibility, file } = entry
  if (!file) {
    return
  }
  const job: ActiveJob = { key }
  active = job
  const resume = Boolean(entry.id)
  let id = entry.id
  let percent = entry.percent
  let confirmed = { ...entry.confirmed }
  updateEntry(key, { update: { type: 'starting' } })

  function handle(update: Update) {
    if (active !== job) {
      return
    }
    if (update.type === 'confirmed') {
      confirmed[update.name] = update.hash
      updateEntry(key, { confirmed: { ...confirmed } })
      return
    }
    if (update.type === 'poster') {
      clearPreview(key)
      updateEntry(key, { preview: URL.createObjectURL(update.blob) })
      return
    }
    if ('percent' in update) {
      percent = Math.max(percent, update.percent)
      const publication = update.type === 'finishing' ? update.publication : undefined
      updateEntry(key, { percent, update, publication })
    } else if (update.type === 'playable' || update.type === 'done') {
      revision++
      if (update.type === 'done') {
        percent = 100
      }
      if (update.type === 'done' || !resume) {
        confirmed = {}
      }
      updateEntry(key, {
        playable: update.video,
        percent,
        update,
        confirmed: { ...confirmed },
        publication: undefined,
      })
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
    if (!id) {
      const created = await createVideo({ title, description: entry.description ?? '', visibility })
      id = created.id
    }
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
    worker.postMessage({
      base: videoPath(id, true),
      file,
      heights: entry.heights,
      posterTime: entry.posterTime,
      resume,
      confirmed: entry.confirmed,
      publication: entry.publication,
    } satisfies Job)
  } catch (reason) {
    if (active !== job) {
      // Creation failed before any worker could upload or publish media.
      dismiss(key)
      return
    }
    handle({ type: 'failed', error: message(reason) })
  }
}

let restored = false

export function restoreQueue() {
  if (!restored) {
    restored = true
    publish(restore().map(entry => ({ ...entry, update: { type: 'paused' } })))
  }
}

export async function analyzeVideo(file: File, signal: AbortSignal) {
  if (!file.size) {
    throw new Error('This file is empty.')
  }
  if (!window.isSecureContext || !('VideoEncoder' in window)) {
    throw new Error('Video encoding needs desktop Chrome on HTTPS or localhost.')
  }
  const { analyze } = await import('./processing/analyze')
  const info = await analyze(file, signal)
  return { ...info, sourceSample: await sourceSample(file) }
}

export type Analysis = Awaited<ReturnType<typeof analyzeVideo>>

let analyzing: { key: string; controller: AbortController } | undefined

function patchDraft(key: string, patch: Partial<Draft>) {
  queue = queue.map(item => {
    if (item.key === key && isDraft(item)) {
      return { ...item, ...patch }
    }
    return item
  })
  notify()
}

type DraftEdit = Partial<
  Pick<Draft, 'title' | 'description' | 'visibility' | 'heights' | 'posterTime' | 'preview'>
>

export function editDraft(key: string, patch: DraftEdit) {
  patchDraft(key, patch)
}

// Inspect one file at a time even when another batch is dropped mid-analysis.
async function inspectNext() {
  if (analyzing) {
    return
  }
  const draft = queue.find((item): item is Draft => isDraft(item) && !item.info && !item.error)
  if (!draft) {
    return
  }
  const controller = new AbortController()
  analyzing = { key: draft.key, controller }
  try {
    const info = await analyzeVideo(draft.file, controller.signal)
    patchDraft(draft.key, { info, preview: info.preview, heights: info.heights })
  } catch (reason) {
    patchDraft(draft.key, { error: message(reason) })
  } finally {
    analyzing = undefined
    void inspectNext()
  }
}

export function defaultTitle(name: string) {
  return name.replace(/\.[^.]+$/, '').trim().slice(0, 150) || 'Untitled video'
}

export function addFiles(files: FileList) {
  restoreQueue()
  const drafts = Array.from(files, (file): Draft => ({
    key: crypto.randomUUID(),
    file,
    name: file.name,
    title: defaultTitle(file.name),
    description: '',
    size: file.size,
    visibility: 'private',
    heights: [],
  }))
  queue = [...queue, ...drafts]
  notify()
  void inspectNext()
}

export function enqueue() {
  const items = queue.map((item): QueueItem => {
    if (!isDraft(item) || !item.info || !item.heights.length) {
      return item
    }
    const { info, error, ...selection } = item
    return {
      ...selection,
      sourceSample: info.sourceSample,
      percent: 0,
      confirmed: {},
      update: { type: 'waiting' },
    }
  })
  publish(items)
  void startNext()
}

export function remove(key: string, mode: 'keep' | 'cancel' = 'cancel') {
  const entry = queue.find(item => item.key === key)
  if (entry && isDraft(entry)) {
    if (analyzing?.key === key) {
      analyzing.controller.abort()
    }
    dismiss(key)
    return
  }
  if (!entry || entry.update.type === 'stopping') {
    return
  }
  if (entry.update.type === 'stop-failed' && entry.id) {
    void stop(key, entry.id, entry.update.action)
    return
  }
  if (key !== active?.key) {
    if (entry.id && entry.update.type !== 'done') {
      void stop(key, entry.id, { type: mode })
      return
    }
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
  const entry = queue.find(item => submitted(item) && item.id === id)
  if (entry) {
    if (entry.key === active?.key) {
      release()
    }
    dismiss(entry.key)
    void startNext()
  }
}

export function pause(key: string) {
  const item = queue.find(entry => entry.key === key)
  if (item && submitted(item) && item.update.type === 'waiting') {
    updateEntry(key, { update: { type: 'paused' } })
    return
  }
  if (key === active?.key && active.worker) {
    release()
    updateEntry(key, { update: { type: 'paused' } })
    void startNext()
  }
}

export async function retryEntry(key: string, selected?: File) {
  const entry = queue.find(item => item.key === key)
  if (!entry || isDraft(entry) || !['paused', 'failed'].includes(entry.update.type)) {
    return
  }
  const file = selected ?? entry.file
  if (!file) {
    return
  }
  if (selected) {
    try {
      if (
        file.size !== entry.size ||
        file.name !== entry.name ||
        (await sourceSample(file)) !== entry.sourceSample
      ) {
        throw new Error('Choose the original video file.')
      }
    } catch (reason) {
      if (queue.includes(entry)) {
        updateEntry(key, { update: { type: 'failed', error: message(reason) } })
      }
      return
    }
  }
  if (queue.includes(entry)) {
    updateEntry(key, { file, update: { type: 'waiting' } })
    void startNext()
  }
}

export async function openFrames(file: File, signal: AbortSignal) {
  const frames = await import('./processing/analyze')
  return frames.openFrames(file, signal)
}
