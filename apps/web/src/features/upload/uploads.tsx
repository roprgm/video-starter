import { CloudUpload } from 'lucide-react'
import { useState } from 'react'
import type { Visibility } from '@app/video'
import { useQueue } from '@app/video/react/upload'
import { enqueue } from '@app/video/upload'
import { notify } from '@/components/ui/feedback'
import { FilePicker } from '@/components/ui/file-picker'
import { useHydrated } from '@/components/ui/use-hydrated'
import { VisibilityField } from '@/components/visibility'
import { QueueItem } from './queue-item'
import styles from './queue.module.css'

function UploadPanel() {
  const ready = useHydrated()
  const [visibility, setVisibility] = useState<Visibility>('private')

  return (
    <fieldset className={styles.panel} aria-label="Upload videos" disabled={!ready}>
      <FilePicker
        className={styles.drop}
        label="Select videos"
        disabled={!ready}
        accept=".mp4,.m4v,.mkv,.mov,.webm,video/mp4,video/webm,video/quicktime"
        onFiles={files => enqueue(files, visibility)}
        onReject={() => notify('Choose an MP4, MOV, WebM or MKV video.')}
      >
        <div className={styles.cloud}>
          <CloudUpload size={30} />
        </div>
        <h2>Drop videos here</h2>
        <p>MP4, MOV, WebM or MKV</p>
      </FilePicker>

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
