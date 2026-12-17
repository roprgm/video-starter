import { ArrowUpRight, CheckCircle2, FileVideo, LoaderCircle, RotateCw, X } from 'lucide-react'
import { Link } from 'react-router'
import { inProgress, remove, retryEntry, type Entry } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { fileSize } from '@/lib/format'
import { watchPath } from '@/paths'
import styles from './queue-item.module.css'

function Status({ entry }: { entry: Entry }) {
  const { update } = entry

  switch (update.type) {
    case 'waiting':
      return <span>Waiting</span>
    case 'starting':
      return <span>Reading video…</span>
    case 'encoding':
      return (
        <div className={styles.encoding}>
          <span>{`Encoding ${update.height}p`}</span>
          <span>{`${fileSize(update.uploaded)} sent`}</span>
          <span>{`${update.percent}%`}</span>
        </div>
      )
    case 'playable':
      return <span>Preparing the next quality…</span>
    case 'finishing':
      return <span>Finishing upload…</span>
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
  const { key, update, playable } = entry

  if (update.type === 'stop-failed') {
    const label = update.action.type === 'cancel' ? 'Retry cancellation' : 'Retry cleanup'
    return (
      <Button variant="plain" onClick={() => remove(key)}>
        <RotateCw size={15} />
        {label}
      </Button>
    )
  }

  if (update.type === 'failed' && !playable) {
    return (
      <Button variant="plain" onClick={() => retryEntry(key)}>
        <RotateCw size={15} />
        Retry
      </Button>
    )
  }

  if (!playable || update.type === 'stopping') {
    return null
  }

  return (
    <>
      <Link to={watchPath(playable.id, true)}>
        View video <ArrowUpRight size={14} />
      </Link>
      {inProgress(entry) && (
        <Button variant="plain" onClick={() => remove(key, 'keep')}>
          Keep lower quality
        </Button>
      )}
    </>
  )
}

export function QueueItem({ entry }: { entry: Entry }) {
  const { key, file, preview, update } = entry
  const working = inProgress(entry)
  const stopping = update.type === 'stopping' || update.type === 'stop-failed'
  const failed = update.type === 'failed' || update.type === 'stop-failed'
  const action = working ? 'Cancel' : 'Dismiss'

  return (
    <li className={styles.item}>
      <div className={styles.preview} aria-hidden="true">
        {preview && <img src={preview} alt="" />}
        {!preview && working && <LoaderCircle className={styles.spin} size={22} />}
        {!preview && !working && <FileVideo size={22} />}
      </div>

      <strong className={styles.name} title={file.name}>
        {file.name}
      </strong>
      <span className={styles.size}>{fileSize(file.size)}</span>

      <div className={styles.status} data-error={failed || undefined}>
        <Status entry={entry} />
      </div>

      {update.type === 'encoding' && (
        <progress
          className={styles.progress}
          aria-label={`Encoding ${file.name} at ${update.height}p`}
          max={100}
          value={update.percent}
        />
      )}

      <div className={styles.actions}>
        <QueueActions entry={entry} />
      </div>

      {!stopping && (
        <Button
          variant="icon"
          className={styles.dismiss}
          aria-label={`${action} ${file.name}`}
          title={action}
          onClick={() => remove(key)}
        >
          <X size={18} />
        </Button>
      )}
    </li>
  )
}
