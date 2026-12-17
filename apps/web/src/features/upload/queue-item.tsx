import { ArrowUpRight, CheckCircle2, FileVideo, LoaderCircle, Pencil, RotateCw, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router'
import { framing } from '@app/video/editor'
import {
  defaultTitle,
  isDraft,
  pause,
  remove,
  retryEntry,
  type Entry,
  type QueueItem as Item,
} from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { durationLabel, fileSize } from '@/lib/format'
import { watchPath } from '@/paths'
import { VisibilityLabel } from '@/components/visibility'
import { EditUpload } from './edit-upload'
import { Review } from './review'
import styles from './queue-item.module.css'

function Status({ entry }: { entry: Entry }) {
  const { update } = entry

  switch (update.type) {
    case 'waiting':
      return <span>Waiting</span>
    case 'paused':
      return <span>Paused</span>
    case 'starting':
      return <span>Reading video…</span>
    case 'encoding': {
      const qualities = update.heights.map(height => height + 'p').join(' + ')
      return (
        <div className={styles.encoding}>
          <span>Encoding {qualities}</span>
          <span>{`${fileSize(update.uploaded)} sent`}</span>
        </div>
      )
    }
    case 'playable':
      return <span>Preparing the next quality…</span>
    case 'finishing':
      if (update.publication) {
        return <span>Publishing…</span>
      }
      return <span>Finishing uploads…</span>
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
      {['waiting', 'encoding', 'playable', 'finishing'].includes(update.type) && (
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

function Progress({ entry }: { entry: Entry }) {
  const failed = entry.update.type === 'failed' || entry.update.type === 'stop-failed'
  return (
    <div className={styles.transfer}>
      <div className={styles.status} data-error={failed || undefined}>
        <Status entry={entry} />
      </div>
      <span>{entry.percent}%</span>
      <progress
        className={styles.progress}
        aria-label={`Upload ${entry.name}`}
        max={100}
        value={entry.percent}
      />
    </div>
  )
}

export function QueueItem({ item }: { item: Item }) {
  const [choosing, setChoosing] = useState(false)
  const { key, name, size, preview } = item
  const displayName = item.title === defaultTitle(name) ? name : item.title
  const tooltip = displayName === name ? name : `${displayName} (${name})`
  const draft = isDraft(item) ? item : undefined
  const entry = isDraft(item) ? undefined : item
  const state = entry?.update.type
  const stopping = state === 'stopping' || state === 'stop-failed'
  const checking = draft && !draft.info && !draft.error
  const missing = draft?.info && !draft.heights.length
  const trim = draft?.edits?.trim
  const duration = trim ? trim.end - trim.start : draft?.info?.duration
  const sizeAfterCrop = draft?.info && framing(draft.info, draft.edits).crop
  let action = 'Cancel'
  if (draft) {
    action = 'Remove'
  } else if (state === 'done') {
    action = 'Dismiss'
  }

  return (
    <li className={styles.item}>
      <div className={styles.preview}>
        {preview && <img src={preview} alt="" />}
        {!preview && checking && <LoaderCircle className={styles.spin} size={22} />}
        {!preview && !checking && <FileVideo size={22} />}
        {!!duration && <span className={styles.duration}>{durationLabel(duration)}</span>}
        {draft?.info && (
          <Button
            variant="plain"
            className={styles.edit}
            aria-label={`Edit video ${name}`}
            title="Edit video and thumbnail"
            onClick={() => setChoosing(true)}
          >
            <Pencil size={17} />
          </Button>
        )}
      </div>
      {draft && choosing && <EditUpload draft={draft} close={() => setChoosing(false)} />}
      <strong className={styles.name} title={tooltip}>{displayName}</strong>
      <div className={styles.meta}>
        <span>{fileSize(size)}</span>
        {sizeAfterCrop && !missing && (
          <span>{sizeAfterCrop.width} × {sizeAfterCrop.height}</span>
        )}
        {missing && <span role="alert">Select a resolution</span>}
        {entry && <VisibilityLabel value={entry.visibility} />}
      </div>
      <div className={styles.controls}>
        {draft && <Review draft={draft} />}
        {entry && <Progress entry={entry} />}
      </div>
      {entry && (
        <div className={styles.actions}>
          <QueueActions entry={entry} />
        </div>
      )}
      {!stopping && (
        <Button
          className={styles.dismiss}
          variant="icon"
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
