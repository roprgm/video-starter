import { ArrowUpRight, CheckCircle2, FileVideo, LoaderCircle, RotateCw, X } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import { inProgress, pause, remove, retryEntry, type Entry } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { fileSize } from '@/lib/format'
import { watchPath } from '@/paths'
import styles from './queue-item.module.css'

function Status({ entry }: { entry: Entry }) {
  const { update } = entry

  switch (update.type) {
    case 'waiting':
      return <span>Waiting</span>
    case 'paused':
      return <span>Paused · {entry.percent}%</span>
    case 'starting':
      return <span>Reading video…</span>
    case 'encoding': {
      const qualities = update.heights.map(height => height + 'p').join(' + ')
      return (
        <div className={styles.encoding}>
          <span>Encoding {qualities}</span>
          <span>{`${fileSize(update.uploaded)} sent`}</span>
          <span>{`${entry.percent}%`}</span>
        </div>
      )
    }
    case 'playable':
      return <span>Preparing the next quality…</span>
    case 'finishing':
      return <span>Publishing {entry.percent}%…</span>
    case 'stopping': {
      const label = update.action.type === 'cancel' ? 'Cancelling upload…' : 'Stopping upload…'
      return <span role="status">{label}</span>
    }
    case 'stop-failed': {
      const error =
        update.action.type === 'cancel'
          ? 'Cancellation unconfirmed. The video may still be available.'
          : 'Could not finish cleaning up the upload.'

      return <span role="alert">{error}</span>
    }
    case 'failed':
      return (
        <span role="alert">
          {update.error} {entry.playable && 'The lower quality is still available.'}
        </span>
      )
    case 'done':
      return (
        <span className={styles.success}>
          <CheckCircle2 size={15} />
          Ready
        </span>
      )
  }
}

function QueueActions({ entry }: { entry: Entry }) {
  const { key, update, playable, file } = entry
  const picker = useRef<HTMLInputElement>(null)
  const resumable = update.type === 'paused' || update.type === 'failed'
  const label = update.type === 'paused' ? 'Resume' : 'Retry'

  function select(event: ChangeEvent<HTMLInputElement>) {
    const original = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (original) {
      void retryEntry(key, original)
    }
  }

  if (update.type === 'stop-failed') {
    const label = update.action.type === 'cancel' ? 'Retry cancellation' : 'Retry cleanup'
    return (
      <Button variant="plain" onClick={() => remove(key)}>
        <RotateCw size={15} />
        {label}
      </Button>
    )
  }

  if (update.type === 'stopping') {
    return null
  }

  return (
    <>
      {resumable && file && (
        <Button variant="plain" onClick={() => retryEntry(key)}>
          {label}
        </Button>
      )}
      {resumable && !file && (
        <>
          <input hidden ref={picker} type="file" onChange={select} />
          <Button variant="plain" onClick={() => picker.current?.click()}>
            Select original
          </Button>
        </>
      )}
      {['encoding', 'playable', 'finishing'].includes(update.type) && (
        <Button variant="plain" onClick={() => pause(key)}>
          Pause
        </Button>
      )}
      {playable && (
        <Link to={watchPath(playable.id, true)}>
          View video <ArrowUpRight size={14} />
        </Link>
      )}
      {playable && update.type !== 'done' && (
        <Button variant="plain" onClick={() => remove(key, 'keep')}>
          Keep lower quality
        </Button>
      )}
    </>
  )
}

export function QueueItem({ entry }: { entry: Entry }) {
  const { key, name, size, preview, update } = entry
  const working = inProgress(entry)
  const stopping = update.type === 'stopping' || update.type === 'stop-failed'
  const failed = update.type === 'failed' || update.type === 'stop-failed'
  const action = update.type === 'done' ? 'Dismiss' : 'Cancel'

  return (
    <li className={styles.item}>
      <div className={styles.preview} aria-hidden="true">
        {preview && <img src={preview} alt="" />}
        {!preview && working && <LoaderCircle className={styles.spin} size={22} />}
        {!preview && !working && <FileVideo size={22} />}
      </div>

      <strong className={styles.name} title={name}>
        {name}
      </strong>
      <span className={styles.size}>{fileSize(size)}</span>

      <div className={styles.status} data-error={failed || undefined}>
        <Status entry={entry} />
      </div>

      <progress
        className={styles.progress}
        aria-label={`Upload ${name}`}
        max={100}
        value={entry.percent}
      />

      <div className={styles.actions}>
        <QueueActions entry={entry} />
      </div>

      {!stopping && (
        <Button
          variant="icon"
          className={styles.dismiss}
          aria-label={`${action} ${name}`}
          title={action}
          onClick={() => remove(key)}
        >
          <X size={18} />
        </Button>
      )}
    </li>
  )
}
