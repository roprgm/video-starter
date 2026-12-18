import { useState, type SubmitEvent } from 'react'
import type { Playlist, PlaylistChange, Video } from '@app/video'
import { changePlaylist, message } from '@app/video/client'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Alert, notify } from '@/components/ui/feedback'
import { ChoiceField, TextField } from '@/components/ui/field'
import { Modal, ModalAction, ModalActions } from '@/components/ui/modal'
import { SortableList } from '@/components/ui/sortable-list'
import type { PlaylistAction } from './playlist-bar'
import styles from './video.module.css'

type PlaylistDialogProps = {
  action: PlaylistAction
  current?: Playlist
  playlists: Playlist[]
  members: Video[]
  selected: string[]
  saved: (playlists: Playlist[], id?: string) => void
  close: () => void
}

const titles = {
  create: 'New playlist',
  rename: 'Rename playlist',
  add: 'Add to playlist',
  remove: 'Remove from playlist',
  order: 'Reorder playlist',
  delete: 'Delete playlist',
}

const labels = {
  create: 'Create playlist',
  rename: 'Save name',
  add: 'Add videos',
  remove: 'Remove',
  order: 'Save order',
  delete: 'Delete playlist',
}

function videoCount(count: number) {
  return `${count} video${count === 1 ? '' : 's'}`
}

export default function PlaylistDialog({
  action, current, playlists, members, selected, saved, close,
}: PlaylistDialogProps) {
  const destinations = playlists.filter(list => list.id !== current?.id)
  const [destination, setDestination] = useState(destinations[0]?.id ?? '')
  const [name, setName] = useState(action === 'rename' ? current?.name ?? '' : '')
  const [order, setOrder] = useState(members)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const target = destinations.find(list => list.id === destination)
  const creating = action === 'create' || (action === 'add' && !target)
  const naming = creating || action === 'rename'
  const adding = selected.filter(id => !target?.videoIds.includes(id)).length
  const label = creating ? labels.create : labels[action]
  const existing = selected.length - adding
  const hint = `${selected.length} selected · ${adding} new · ${existing} already in playlist`

  async function save(change: PlaylistChange) {
    const updated = await changePlaylist(change)
    if (change.type === 'create') {
      saved(updated, updated.at(-1)?.id)
      notify('Playlist created')
    } else if (change.type === 'delete') {
      saved(updated, '')
      notify('Playlist deleted')
    } else if (change.type === 'add') {
      saved(updated, change.id)
      notify(`${videoCount(adding)} added`)
    } else {
      saved(updated)
      notify('Playlist updated')
    }
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setFailure('')
    try {
      if (creating) {
        await save({ type: 'create', name, videoIds: selected })
      } else if (action === 'add' && target) {
        await save({ type: 'add', id: target.id, version: target.version, videoIds: selected })
      } else if (current) {
        const { id, version } = current
        if (action === 'rename') {
          await save({ type: 'rename', id, version, name })
        } else if (action === 'order') {
          await save({ type: 'order', id, version, videoIds: order.map(video => video.id) })
        } else if (action === 'remove') {
          await save({ type: 'remove', id, version, videoIds: selected })
        }
      }
      close()
    } catch (reason) {
      setFailure(message(reason))
    } finally {
      setBusy(false)
    }
  }

  if (action === 'delete' && current) {
    const { id, version } = current
    return (
      <ConfirmDialog
        title="Delete playlist?"
        description={`“${current.name}” will be deleted. Its videos will stay in the library.`}
        label="Delete playlist"
        pendingLabel="Deleting…"
        action={() => save({ type: 'delete', id, version })}
        close={close}
      />
    )
  }

  return (
    <Modal title={titles[action]} busy={busy} close={close}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.form} inert={busy}>
          {action === 'add' && destinations.length > 0 && (
            <ChoiceField
              label="Playlist"
              name="playlist"
              hint={hint}
              options={[...destinations.map(list => list.id), '']}
              value={destination}
              onChange={setDestination}
              renderOption={id => destinations.find(list => list.id === id)?.name ?? 'New playlist'}
            />
          )}
          {action === 'add' && !destinations.length && (
            <p>Create a playlist for {videoCount(selected.length)}. Visibility stays the same.</p>
          )}
          {naming && (
            <TextField
              label="Playlist name"
              name="name"
              required
              maxLength={80}
              value={name}
              onChange={event => setName(event.target.value)}
            />
          )}
          {action === 'remove' && (
            <p>
              Remove {videoCount(selected.length)} from “{current?.name}”? The videos will
              stay in your library.
            </p>
          )}
          {action === 'order' && (
            <>
              <p>Drag or use arrows to sort all {order.length} videos.</p>
              <SortableList items={order} onChange={setOrder} />
            </>
          )}
        </div>
        <Alert>{failure}</Alert>
        <ModalActions>
          <Button type="button" variant="secondary" disabled={busy} onClick={close}>
            Cancel
          </Button>
          <ModalAction
            type="submit"
            pending={busy}
            disabled={(naming && !name.trim()) || (action === 'add' && !adding)}
          >
            {label}
          </ModalAction>
        </ModalActions>
      </form>
    </Modal>
  )
}
