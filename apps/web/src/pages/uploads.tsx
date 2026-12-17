import { CloudUpload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { VisibilityField } from '@/components/visibility'
import type { Visibility } from '@app/video'
import { enqueue } from '@app/video/upload'
import { useQueue } from '@app/video/react/upload'
import { QueueItem } from '@/features/upload/queue-item'
import '@/features/upload/queue.css'

function UploadPanel() {
  const input = useRef<HTMLInputElement>(null)
  const [ready, setReady] = useState(false)
  const [over, setOver] = useState(false)
  const [visibility, setVisibility] = useState<Visibility>('private')
  const dropClass = over ? 'drop over' : 'drop'

  useEffect(() => setReady(true), [])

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
    <fieldset className="upload-panel" aria-label="Upload videos" disabled={!ready}>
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
        className={dropClass}
        onDragOver={dragOver}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <div className="cloud">
          <CloudUpload size={30} />
        </div>
        <h2>Drop videos here</h2>
        <p>MP4, MOV, WebM or MKV</p>
        <button className="primary" onClick={() => input.current?.click()}>
          Select videos
        </button>
      </div>

      <VisibilityField value={visibility} onChange={setVisibility} />
    </fieldset>
  )
}

export default function Uploads() {
  const queue = useQueue()

  return (
    <main className="narrow">
      <h1>Uploads</h1>
      <UploadPanel />

      <section className="queue">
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
