import { Check, CloudUpload, Plus } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useQueue, usePublications, useActiveCount } from '@app/video/react/upload'
import { addFiles, enqueue, isDraft, restoreQueue } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/components/ui/use-hydrated'
import { fileSize } from '@/lib/format'
import { QueueItem } from './queue-item'
import styles from './uploads.module.css'

function useFileDrop() {
  const [over, setOver] = useState(false)

  useEffect(() => {
    function dragOver(event: DragEvent) {
      if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        setOver(true)
      }
    }

    function leave(event: DragEvent) {
      if (!event.relatedTarget) {
        setOver(false)
      }
    }

    function drop(event: DragEvent) {
      setOver(false)
      if (event.dataTransfer?.files.length) {
        event.preventDefault()
        addFiles(event.dataTransfer.files)
      }
    }

    window.addEventListener('dragover', dragOver)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', dragOver)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
    }
  }, [])

  return over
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
  const input = useRef<HTMLInputElement>(null)
  const ready = useHydrated()
  const over = useFileDrop()
  const queue = useQueue()
  const drafts = queue.filter(isDraft)
  const submitted = queue.length - drafts.length
  const editing = drafts.some(item => !item.error)
  const checking = drafts.some(item => !item.info && !item.error)
  const incomplete = drafts.some(item => item.info && !item.heights.length)
  const count = drafts.filter(item => item.info && item.heights.length).length
  const completed = queue.filter(item => !isDraft(item) && item.update.type === 'done').length
  const empty = queue.length === 0
  const label = count === 1 ? 'Upload 1 video' : `Upload ${count} videos`
  useEffect(restoreQueue, [])

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget
    if (field.files?.length) {
      addFiles(field.files)
      field.value = ''
    }
  }

  function browse() {
    input.current?.click()
  }

  return (
    <main className={styles.narrow}>
      <input
        hidden
        ref={input}
        type="file"
        accept=".mp4,.m4v,.mkv,.mov,.webm,video/mp4,video/webm,video/quicktime"
        multiple
        onChange={selectFiles}
      />
      <div className={styles.toolbar}>
        <h1>Uploads {!empty && <span className="count">{queue.length}</span>}</h1>
        {!empty && (
          <div className={styles.controls}>
            <Button variant="secondary" aria-label="Select videos" title="Add videos" onClick={browse}>
              <Plus size={19} />
            </Button>
            {editing && (
              <Button disabled={checking || !count || incomplete} onClick={enqueue}>
                <CloudUpload size={17} />
                {count > 0 && label}
                {!count && 'Upload videos'}
              </Button>
            )}
            {!editing && (
              <span className={styles.summary} role="status">
                {submitted > 0 && completed === submitted && <Check size={16} />}
                {submitted > 0 && <span>{completed} of {submitted} ready</span>}
                {!submitted && 'Check your files'}
              </span>
            )}
          </div>
        )}
      </div>
      {capacity && <StorageUsage capacity={capacity} />}
      {empty && (
        <div className={styles.drop}>
          <div className={styles.cloud}><CloudUpload size={30} /></div>
          <h2>Drop videos here</h2>
          <p>MP4, MOV, WebM or MKV · Review before uploading</p>
          <Button disabled={!ready} onClick={browse}><Plus size={18} /> Select videos</Button>
        </div>
      )}
      {!empty && (
        <section aria-label="Upload queue">
          <ul className={styles.queue}>
            {queue.map(item => <QueueItem key={item.key} item={item} />)}
          </ul>
          <p className={styles.note}>
            Drop more videos anywhere on this page. Keep this tab open during uploads.
            After a reload, select the original files to resume within 24 hours.
          </p>
        </section>
      )}
      {over && (
        <div className={styles.overlay}>
          <CloudUpload size={36} />
          Drop to add videos
        </div>
      )}
    </main>
  )
}
