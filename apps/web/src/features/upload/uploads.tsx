import { CloudUpload } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import type { Visibility } from '@app/video'
import { useQueue } from '@app/video/react/upload'
import { enqueue } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/components/ui/use-hydrated'
import { VisibilityField } from '@/components/visibility'
import { QueueItem } from './queue-item'
import styles from './queue.module.css'

function UploadPanel() {
  const input = useRef<HTMLInputElement>(null)
  const ready = useHydrated()
  const [over, setOver] = useState(false)
  const [visibility, setVisibility] = useState<Visibility>('private')

  function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget
    if (field.files) {
      enqueue(field.files, visibility)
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
    enqueue(event.dataTransfer.files, visibility)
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
        data-dragging={over || undefined}
        onDragOver={dragOver}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <div className={styles.cloud}>
          <CloudUpload size={30} />
        </div>
        <h2>Drop videos here</h2>
        <p>MP4, MOV, WebM or MKV</p>
        <Button onClick={() => input.current?.click()}>
          Select videos
        </Button>
      </div>

      <VisibilityField inline value={visibility} onChange={setVisibility} />
    </fieldset>
  )
}

export function Uploads() {
  const queue = useQueue()

  return (
    <main className={styles.narrow}>
      <h1>Uploads</h1>
      <UploadPanel />

      <section className={styles.queue}>
        <h2>
          Upload queue <span className="count">{queue.length}</span>
        </h2>
        <p>Keep this tab open while your browser processes and uploads videos.</p>

        <ul>
          {queue.map(entry => (
            <QueueItem key={entry.key} entry={entry} />
          ))}
        </ul>
      </section>
    </main>
  )
}
