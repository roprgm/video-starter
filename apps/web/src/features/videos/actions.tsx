import { Ellipsis, ExternalLink, Link2, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Video } from '@app/video'
import { deleteVideo } from '@app/video/client'
import { forgetVideo } from '@app/video/upload'
import { MenuLink } from '@/components/menu-link'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { notify } from '@/components/ui/feedback'
import { Menu, MenuItem } from '@/components/ui/menu'
import { watchPath } from '@/paths'
import { EditDialog } from './edit-dialog'
import styles from './video.module.css'

type Refresh = (deleted?: boolean) => void
type Selection = { type: 'edit' | 'delete'; video: Video }
type OpenDialog = (selection: Selection) => void

async function discard(video: Video, refresh: Refresh) {
  await deleteVideo(video.id)
  forgetVideo(video.id)
  refresh(true)
}

type ActionProps = { video: Video; openDialog: OpenDialog }

function Actions({ video, openDialog }: ActionProps) {
  const path = watchPath(video.id)

  async function copy() {
    const link = new URL(path, location.origin).href
    try {
      await navigator.clipboard.writeText(link)
      notify('Link copied')
    } catch {
      window.prompt('Copy this link', link)
    }
  }

  return (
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
  )
}

// A refreshed list can filter out the card that opened the editor.
export function useVideoActions(refresh: Refresh) {
  const [selection, setSelection] = useState<Selection>()

  function close() {
    setSelection(undefined)
  }

  let dialog = null
  if (selection?.type === 'edit') {
    const { id } = selection.video
    dialog = <EditDialog key={id} id={id} onSave={refresh} close={close} />
  } else if (selection?.type === 'delete') {
    const { video } = selection
    dialog = (
      <ConfirmDialog
        title="Delete video?"
        description={`“${video.title}” and its links will be removed permanently.`}
        label="Delete video"
        pendingLabel="Deleting…"
        action={() => discard(video, refresh)}
        close={close}
      />
    )
  }

  function renderActions(video: Video) {
    return <Actions video={video} openDialog={setSelection} />
  }

  return { renderActions, dialog }
}

export type VideoActions = ReturnType<typeof useVideoActions>
