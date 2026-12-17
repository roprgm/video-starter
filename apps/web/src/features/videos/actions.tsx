import { Ellipsis, ExternalLink, Link2, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Video } from '@app/video'
import { deleteVideo, message } from '@app/video/client'
import { forgetVideo } from '@app/video/upload'
import { MenuLink } from '@/components/menu-link'
import { Button } from '@/components/ui/button'
import { Alert, Toast } from '@/components/ui/feedback'
import { Menu, MenuItem } from '@/components/ui/menu'
import { Modal } from '@/components/ui/modal'
import { watchPath } from '@/paths'
import { EditDialog } from './edit-dialog'
import styles from './video.module.css'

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
        <Button variant="secondary" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button variant="danger" disabled={busy} onClick={discard}>
          {label}
        </Button>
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
      <Menu
        label={`Actions for ${video.title}`}
        trigger={<Ellipsis size={21} />}
        variant="icon"
        className={styles.more}
      >
        <MenuItem onSelect={() => openDialog({ type: 'edit', video })}>
          <Pencil />
          Edit details
        </MenuItem>
        {video.visibility !== 'private' && (
          <>
            <MenuItem onSelect={copy}>
              <Link2 />
              Copy link
            </MenuItem>
            <MenuLink to={path}>
              <ExternalLink />
              View as visitor
            </MenuLink>
          </>
        )}
        <MenuItem danger onSelect={() => openDialog({ type: 'delete', video })}>
          <Trash2 />
          Delete video
        </MenuItem>
      </Menu>

      {feedback && <Toast>{feedback}</Toast>}
    </>
  )
}
