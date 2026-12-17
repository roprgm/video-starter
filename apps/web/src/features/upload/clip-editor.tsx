import { useState } from 'react'
import { editDraft, type Draft } from '@app/video/upload'
import { Button } from '@/components/ui/button'
import { TextArea, TextField } from '@/components/ui/field'
import { Modal, ModalAction, ModalActions } from '@/components/ui/modal'
import { VisibilityField } from '@/components/visibility-field'
import { LocalPlayer, frameTime } from './local-player'
import styles from './clip-editor.module.css'

export function ClipEditor({ draft, close }: { draft: Draft; close: () => void }) {
  const [title, setTitle] = useState(draft.title)
  const [description, setDescription] = useState(draft.description)
  const [visibility, setVisibility] = useState(draft.visibility)
  const [poster, setPoster] = useState({ posterTime: draft.posterTime, preview: draft.preview })
  const [reading, setReading] = useState(false)
  const selected = poster.posterTime ?? 0

  function save() {
    editDraft(draft.key, {
      title: title.trim(),
      description: description.trim(),
      visibility,
      ...poster,
    })
    close()
  }

  return (
    <Modal title="Edit video" wide disablePointerDismissal busy={false} close={close}>
      <div className={styles.body}>
        <LocalPlayer
          file={draft.file}
          start={draft.info?.start ?? 0}
          durationHint={draft.info?.duration}
          initialTime={draft.posterTime ?? 0}
          reading={reading}
          setReading={setReading}
          choose={(posterTime, preview) => setPoster({ posterTime, preview })}
        />
        <div className={styles.details}>
          <div className={styles.poster}>
            <img src={poster.preview} alt="Selected thumbnail" />
            <div>
              <strong>Thumbnail</strong>
              <p aria-live="polite">{frameTime(selected)}</p>
            </div>
          </div>
          <TextField
            label="Title"
            name="title"
            required
            maxLength={150}
            value={title}
            onChange={event => setTitle(event.target.value)}
          />
          <TextArea
            name="description"
            label="Description"
            placeholder="Add a description"
            rows={4}
            maxLength={5000}
            value={description}
            onChange={event => setDescription(event.target.value)}
          />
          <VisibilityField value={visibility} onChange={setVisibility} />
        </div>
      </div>
      <ModalActions>
        <Button variant="secondary" onClick={close}>Cancel</Button>
        <ModalAction disabled={reading || !title.trim()} onClick={save}>Save changes</ModalAction>
      </ModalActions>
    </Modal>
  )
}
