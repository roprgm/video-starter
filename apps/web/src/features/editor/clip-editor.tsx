import { useCallback, useState } from 'react'
import { message } from '@app/video/client'
import { original, type Edits, type Size } from '@app/video/editor'
import type { Visibility } from '@app/video'
import { Button } from '@/components/ui/button'
import { TextArea, TextField } from '@/components/ui/field'
import { Modal, ModalAction, ModalActions } from '@/components/ui/modal'
import { VisibilityField } from '@/components/visibility-field'
import { LocalPlayer } from './local-player'
import { FramedMedia, FramingControls } from './framing'
import { frameTime } from './timeline'
import styles from './clip-editor.module.css'

export type Clip = {
  title: string
  description: string
  visibility: Visibility
  edits?: Edits
  posterTime?: number
}

type Props = {
  file: File
  source: Size & { start: number; duration?: number; preview: string }
  initial: Clip
  commit: (clip: Clip & { edits: Edits }, preview: string) => Promise<void>
  close: () => void
}

export function ClipEditor({ file, source, initial, commit, close }: Props) {
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [visibility, setVisibility] = useState(initial.visibility)
  const [edits, setEdits] = useState(initial.edits ?? original)
  const [poster, setPoster] = useState({ time: initial.posterTime ?? 0, preview: source.preview })
  const [reading, setReading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const trim = edits.trim
  const outside = !!trim && (poster.time < trim.start || poster.time >= trim.end)

  const selected = outside ? trim.start : poster.time
  const choose = useCallback((time: number, preview: string) => {
    setPoster({ time, preview })
  }, [])

  async function save() {
    setSaving(true)
    try {
      await commit({
        title: title.trim(),
        description: description.trim(),
        visibility,
        edits,
        posterTime: poster.time,
      }, poster.preview)
      close()
    } catch (reason) {
      setError(message(reason))
      setSaving(false)
    }
  }

  return (
    <Modal title="Edit video" wide disablePointerDismissal busy={saving} close={close}>
      <div className={styles.body} inert={saving}>
        <LocalPlayer
          file={file}
          source={source}
          edits={edits}
          changeTrim={trim => setEdits({ ...edits, trim })}
          start={source.start}
          durationHint={source.duration}
          initialTime={initial.posterTime ?? 0}
          reading={reading}
          setReading={setReading}
          missingPoster={outside}
          choose={choose}
        />
        <div className={styles.details}>
          <FramingControls
            source={source}
            edits={edits}
            change={setEdits}
            reset={() => setEdits(original)}
          />
          <div className={styles.poster}>
            <div className={styles.thumbnail}>
              {!outside && (
                <FramedMedia source={source} edits={edits}>
                  <img src={poster.preview} alt="Selected thumbnail" />
                </FramedMedia>
              )}
            </div>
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
            label="Description"
            name="description"
            maxLength={5000}
            rows={3}
            value={description}
            onChange={event => setDescription(event.target.value)}
          />
          <VisibilityField value={visibility} onChange={setVisibility} />
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
      <ModalActions>
        <Button variant="secondary" disabled={saving} onClick={close}>Cancel</Button>
        <ModalAction pending={saving} disabled={reading || outside || !title.trim()} onClick={save}>
          Save changes
        </ModalAction>
      </ModalActions>
    </Modal>
  )
}
