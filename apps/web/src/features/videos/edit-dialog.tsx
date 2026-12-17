import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react'
import {
  ApiError,
  loadEditor,
  message,
  updateVideo,
  type EditableVideo,
} from '@app/video/client'
import { Alert, Modal } from '@/components/ui'
import { VisibilityField } from '@/components/visibility'
import type { Details, Video } from '@app/video'

type EditorProps = {
  video: Video
  busy: boolean
  onSave: (details: Details) => void
}

function Editor({ video, busy, onSave }: EditorProps) {
  const input = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(video.title)
  const [invalid, setInvalid] = useState(false)
  const [description, setDescription] = useState(video.description)
  const [visibility, setVisibility] = useState(video.visibility)
  const titleError = invalid ? 'title-error' : undefined

  function changeTitle(event: ChangeEvent<HTMLInputElement>) {
    setTitle(event.currentTarget.value)
    setInvalid(false)
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!title.trim()) {
      setInvalid(true)
      input.current?.focus()
      return
    }

    onSave({ title, description, visibility })
  }

  return (
    <form id="edit" noValidate inert={busy} onSubmit={submit}>
      <div className="field">
        <label>
          Title
          <input
            ref={input}
            required
            maxLength={150}
            value={title}
            aria-invalid={invalid}
            aria-describedby={titleError}
            onChange={changeTitle}
          />
        </label>
        {invalid && (
          <p id={titleError} role="alert" className="error">
            Enter a title with at least one non-space character.
          </p>
        )}
      </div>

      <label>
        Description
        <textarea
          rows={4}
          maxLength={5000}
          value={description}
          placeholder="Add a description"
          onChange={event => setDescription(event.target.value)}
        />
      </label>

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
        <button className="secondary" disabled={saving} onClick={close}>
          Cancel
        </button>
        {showReload && (
          <button className="primary" disabled={busy} onClick={reload}>
            Reload latest
          </button>
        )}
        {!showReload && (
          <button form="edit" className="primary" disabled={!loaded || busy}>
            {saveLabel}
          </button>
        )}
      </footer>
    </Modal>
  )
}
