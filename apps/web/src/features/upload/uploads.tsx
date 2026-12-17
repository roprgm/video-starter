import { CloudUpload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import type { Visibility } from '@app/video'
import { message } from '@app/video/client'
import { useQueue, usePublications, useActiveCount } from '@app/video/react/upload'
import { analyzeVideo, enqueue, restoreQueue } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/components/ui/use-hydrated'
import { VisibilityField } from '@/components/visibility-field'
import { fileSize } from '@/lib/format'
import { Review, type Draft } from './review'
import { QueueItem } from './queue-item'
import styles from './uploads.module.css'

function uploadLabel(count: number, checking: boolean) {
  if (checking) {
    return 'Checking videos…'
  }
  if (!count) {
    return 'Upload videos'
  }
  return count === 1 ? 'Upload 1 video' : `Upload ${count} videos`
}

function UploadPanel({ hasUploads }: { hasUploads: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const ready = useHydrated()
  const [over, setOver] = useState(false)
  const [visibility, setVisibility] = useState<Visibility>('private')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const compact = hasUploads || drafts.length > 0
  const checking = drafts.find(draft => !draft.info && !draft.error)
  const readyCount = drafts.filter(draft => draft.info && draft.heights.length).length
  const incomplete = drafts.some(draft => draft.info && !draft.heights.length)
  const label = uploadLabel(readyCount, !!checking)

  function patch(key: string, changes: Partial<Draft>) {
    setDrafts(items =>
      items.map(item => {
        if (item.key === key) {
          return { ...item, ...changes }
        }
        return item
      }),
    )
  }

  // Inspect one file at a time so a large drop cannot exhaust the browser's decoders.
  useEffect(() => {
    if (!checking) {
      return
    }
    const controller = new AbortController()
    analyzeVideo(checking.file, controller.signal).then(
      info => {
        if (!controller.signal.aborted) {
          patch(checking.key, { info, heights: info.heights })
        }
      },
      reason => {
        if (!controller.signal.aborted) {
          patch(checking.key, { error: message(reason) })
        }
      },
    )
    return () => controller.abort()
  }, [checking])

  function add(files: FileList) {
    const added = Array.from(files, file => ({ key: crypto.randomUUID(), file, heights: [] }))
    setDrafts(items => [...items, ...added])
  }

  function upload() {
    const selections = drafts.flatMap(({ file, info, heights }) => {
      if (!info || !heights.length) {
        return []
      }
      return [{ file, heights, sourceSample: info.sourceSample }]
    })
    enqueue(selections, visibility)
    setDrafts(items => items.filter(item => !item.info))
  }

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget
    if (field.files) {
      add(field.files)
      field.value = ''
    }
  }

  function dragOver(event: DragEvent) {
    event.preventDefault()
    setOver(true)
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setOver(false)
    add(event.dataTransfer.files)
  }

  return (
    <fieldset className={styles.panel} aria-label="Upload videos" disabled={!ready}>
      {ready && (
        <input
          hidden
          ref={input}
          type="file"
          accept=".mp4,.m4v,.mkv,.mov,.webm,video/mp4,video/webm,video/quicktime"
          multiple
          onChange={selectFiles}
        />
      )}

      <div
        className={styles.drop}
        data-compact={compact || undefined}
        data-dragging={over || undefined}
        onDragOver={dragOver}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <div className={styles.cloud}>
          <CloudUpload size={30} />
        </div>
        <h2>Drop videos here</h2>
        <p>MP4, MOV, WebM or MKV · Review before uploading</p>
        <Button onClick={() => input.current?.click()}>Select videos</Button>
      </div>

      {drafts.length > 0 && (
        <section className={styles.review} aria-label="Review uploads">
          <h2>Review uploads</h2>
          <p>Choose one or more resolutions per video. Only compatible files will upload.</p>
          <ul>
            {drafts.map(draft => (
              <Review
                key={draft.key}
                draft={draft}
                change={heights => patch(draft.key, { heights })}
                remove={() => setDrafts(items => items.filter(item => item.key !== draft.key))}
              />
            ))}
          </ul>
        </section>
      )}
      <div className={styles.confirm}>
        <VisibilityField inline value={visibility} onChange={setVisibility} />
        {drafts.length > 0 && (
          <Button disabled={!!checking || !readyCount || incomplete} onClick={upload}>
            <CloudUpload size={17} />
            {label}
          </Button>
        )}
      </div>
    </fieldset>
  )
}

function StorageUsage({ capacity }: { capacity: number }) {
  const revision = usePublications()
  const active = useActiveCount()
  const [used, setUsed] = useState<number>()
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/storage', { signal: controller.signal })
      .then(response => response.json())
      .then(data => setUsed(data?.used))
      .catch(() => {
        if (!controller.signal.aborted) {
          setUsed(undefined)
        }
      })
    return () => controller.abort()
  }, [active, revision])
  const amount = used === undefined ? '—' : fileSize(used)
  return (
    <p>
      Storage including reservations · {amount} of {fileSize(capacity)}
    </p>
  )
}

export function Uploads({ capacity }: { capacity?: number }) {
  const queue = useQueue()
  useEffect(restoreQueue, [])

  return (
    <main className={styles.narrow}>
      <h1>Uploads</h1>
      {capacity && <StorageUsage capacity={capacity} />}
      <UploadPanel hasUploads={queue.length > 0} />

      <section className={styles.queue}>
        <h2>
          Upload queue <span className="count">{queue.length}</span>
        </h2>
        <p>
          Keep this tab open to upload. After a reload, select the original file to resume
          within 24 hours.
        </p>

        <ul>
          {queue.map(entry => (
            <QueueItem key={entry.key} entry={entry} />
          ))}
        </ul>
      </section>
    </main>
  )
}
