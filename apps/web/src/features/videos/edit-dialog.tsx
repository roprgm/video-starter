import { useEffect, useReducer, useState } from 'react'
import type { Details, Video } from '@app/video'
import {
  ApiError,
  loadEditor,
  message,
  updateVideo,
  type EditableVideo,
} from '@app/video/client'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/feedback'
import { Form, TextArea, TextField } from '@/components/ui/field'
import { Modal, ModalAction, ModalActions } from '@/components/ui/modal'
import { VisibilityField } from '@/components/visibility-field'
import { Thumbnail, thumbnailData } from './thumbnail'
import styles from './video.module.css'

function validateTitle(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'Enter a title with at least one non-space character.'
  }
  return null
}

type EditorProps = {
  video: Video
  busy: boolean
  onSave: (details: Details, thumbnail?: File | null) => void
}

function Editor({ video, busy, onSave }: EditorProps) {
  const [thumbnail, setThumbnail] = useState<File | null>()
  const [visibility, setVisibility] = useState(video.visibility)

  return (
    <Form
      id="edit"
      className={styles.form}
      inert={busy}
      onFormSubmit={(details: Details) => onSave(details, thumbnail)}
    >
      <TextField
        name="title"
        label="Title"
        required
        maxLength={150}
        defaultValue={video.title}
        validate={validateTitle}
      />
      <TextArea
        name="description"
        label="Description"
        rows={4}
        maxLength={5000}
        defaultValue={video.description}
        placeholder="Add a description"
      />
      <Thumbnail video={video} value={thumbnail} onChange={setThumbnail} />
      <VisibilityField value={visibility} onChange={setVisibility} />
    </Form>
  )
}

type EditDialogProps = {
  id: string
  onSave: () => void
  close: () => void
}

export function EditDialog({ id, onSave, close }: EditDialogProps) {
  const [loaded, setLoaded] = useState<EditableVideo>()
  const [failure, setFailure] = useState('')
  const [pending, setPending] = useState<'load' | 'save' | null>(null)
  const [conflict, setConflict] = useState(false)
  const [attempt, reload] = useReducer(value => value + 1, 0)
  const busy = pending !== null
  const saving = pending === 'save'
  const saveLabel = saving ? 'Saving…' : 'Save changes'

  useEffect(() => {
    let current = true
    setPending('load')
    setFailure('')

    loadEditor(id).then(
      result => {
        if (current) {
          setLoaded(result)
          setConflict(false)
          setPending(null)
        }
      },
      reason => {
        if (current) {
          setFailure(message(reason))
          setPending(null)
        }
      },
    )

    return () => {
      current = false
    }
  }, [id, attempt])

  async function save(details: Details, file?: File | null) {
    if (!loaded || busy || conflict) {
      return
    }

    setPending('save')
    setFailure('')

    try {
      const thumbnail = file ? await thumbnailData(file) : file
      await updateVideo(id, { ...details, thumbnail }, loaded.etag)
      onSave()
      close()
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 412) {
        setConflict(true)
      } else {
        setFailure(message(reason))
      }
    } finally {
      setPending(null)
    }
  }

  const showReload = conflict || (!loaded && !!failure)

  return (
    <Modal title="Edit video" close={close} busy={saving} loading={pending === 'load'}>
      {loaded && <Editor key={loaded.etag} video={loaded.video} busy={busy} onSave={save} />}
      {conflict && (
        <Alert>
          This video changed while you were editing. Copy any edits you want to keep. Reloading
          will replace your draft with the latest version.
        </Alert>
      )}
      <Alert>{failure}</Alert>

      <ModalActions>
        <Button variant="secondary" disabled={saving} onClick={close}>
          Cancel
        </Button>
        {showReload && (
          <ModalAction pending={busy} onClick={reload}>
            Reload latest
          </ModalAction>
        )}
        {!showReload && (
          <ModalAction type="submit" form="edit" disabled={!loaded} pending={busy}>
            {saveLabel}
          </ModalAction>
        )}
      </ModalActions>
    </Modal>
  )
}
