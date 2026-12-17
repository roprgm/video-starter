import { Ellipsis, ExternalLink, Link2, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { deleteVideo, message } from '@app/video/client'
import { watchPath } from '@/paths'
import { Alert, Modal, Popover } from '@/components/ui'
import { forgetVideo } from '@app/video/upload'
import type { Video } from '@app/video'
import { EditDialog } from './edit-dialog'

type Refresh = (deleted?: boolean) => void
type Selection = { type: 'edit' | 'delete'; video: Video }
export type OpenDialog = (selection: Selection) => void

type DeleteDialogProps = {
  video: Video
  refresh: Refresh
  close: () => void
}

function DeleteDialog({ video, refresh, close }: DeleteDialogProps) {
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const label = busy ? 'Deleting…' : 'Delete video'

  async function discard() {
    setBusy(true)
    setFailure('')
    try {
      await deleteVideo(video.id)
      forgetVideo(video.id)
      refresh(true)
      close()
    } catch (reason) {
      setFailure(message(reason))
      setBusy(false)
    }
  }

  return (
    <Modal title="Delete video?" close={close} busy={busy}>
      <p>“{video.title}” and its links will be removed permanently.</p>
      <Alert>{failure}</Alert>

      <footer>
        <button className="secondary" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button className="danger" disabled={busy} onClick={discard}>
          {label}
        </button>
      </footer>
    </Modal>
  )
}

// A refreshed list can filter out the card that opened the editor.
export function useVideoDialog(refresh: Refresh) {
  const [selection, setSelection] = useState<Selection>()

  function close() {
    setSelection(undefined)
  }

  let dialog = null
  if (selection?.type === 'edit') {
    const { id } = selection.video
    dialog = <EditDialog key={id} id={id} onSave={refresh} close={close} />
  } else if (selection?.type === 'delete') {
    dialog = <DeleteDialog video={selection.video} refresh={refresh} close={close} />
  }
  return { openDialog: setSelection, dialog }
}

type ActionProps = { video: Video; openDialog: OpenDialog }

export function Actions({ video, openDialog }: ActionProps) {
  const [feedback, setFeedback] = useState('')
  const path = watchPath(video.id)

  async function copy() {
    const link = new URL(path, location.origin).href
    try {
      await navigator.clipboard.writeText(link)
      setFeedback('Link copied')
      setTimeout(() => setFeedback(''), 2200)
    } catch {
      window.prompt('Copy this link', link)
    }
  }

  return (
    <>
      <Popover
        label={`Actions for ${video.title}`}
        trigger={<Ellipsis size={21} />}
        className="icon-btn more"
      >
        <button onClick={() => openDialog({ type: 'edit', video })}>
          <Pencil />
          Edit details
        </button>
        {video.visibility !== 'private' && (
          <>
            <button onClick={copy}>
              <Link2 />
              Copy link
            </button>
            <Link to={path}>
              <ExternalLink />
              View as visitor
            </Link>
          </>
        )}
        <button className="delete" onClick={() => openDialog({ type: 'delete', video })}>
          <Trash2 />
          Delete video
        </button>
      </Popover>

      {feedback && (
        <span role="status" className="toast">
          {feedback}
        </span>
      )}
    </>
  )
}
