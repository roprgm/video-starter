import { useEffect, useReducer, useState, type SubmitEvent } from 'react'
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
import { TextArea, TextField } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { VisibilityField } from '@/components/visibility'
import styles from './video.module.css'

type EditorProps = {
  video: Video
  busy: boolean
  onSave: (details: Details) => void
}

function Editor({ video, busy, onSave }: EditorProps) {
  const [visibility, setVisibility] = useState(video.visibility)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    onSave({
      title: String(fields.get('title')),
      description: String(fields.get('description')),
      visibility,
    })
  }

  return (
    <form id="edit" className={styles.form} inert={busy} onSubmit={submit}>
      <TextField
        name="title"
        label="Title"
        required
        pattern=".*\S.*"
        maxLength={150}
        defaultValue={video.title}
        validationMessage="Enter a title with at least one non-space character."
      />
      <TextArea
        name="description"
        label="Description"
        rows={4}
        maxLength={5000}
        defaultValue={video.description}
        placeholder="Add a description"
      />
      <VisibilityField value={visibility} onChange={setVisibility} />
    </form>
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

  async function save(details: Details) {
    if (!loaded || busy || conflict) {
      return
    }

    setPending('save')
    setFailure('')

    try {
      await updateVideo(id, details, loaded.etag)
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

      <footer>
        <Button variant="secondary" disabled={saving} onClick={close}>
          Cancel
        </Button>
        {showReload && (
          <Button disabled={busy} onClick={reload}>
            Reload latest
          </Button>
        )}
        {!showReload && (
          <Button
            type="submit"
            form="edit"
            disabled={!loaded || busy}
            focusableWhenDisabled={saving}
          >
            {saveLabel}
          </Button>
        )}
      </footer>
    </Modal>
  )
}
