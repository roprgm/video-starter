import { AlertDialog } from '@base-ui/react/alert-dialog'
import { useActionState, useRef } from 'react'
import { buttonClass } from './button'
import { Alert } from './feedback'
import { ModalAction, ModalActions } from './modal'
import styles from './modal.module.css'

type ConfirmDialogProps = {
  title: string
  description: string
  action: () => Promise<void>
  label: string
  pendingLabel: string
  close: () => void
}

export function ConfirmDialog({
  title,
  description,
  action,
  label,
  pendingLabel,
  close,
}: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  const [failure, submit, pending] = useActionState(async () => {
    try {
      await action()
      close()
      return ''
    } catch (reason) {
      return reason instanceof Error ? reason.message : 'Could not complete the action.'
    }
  }, '')

  function handleOpenChange(open: boolean, details: AlertDialog.Root.ChangeEventDetails) {
    if (pending) {
      details.cancel()
    } else if (!open) {
      close()
    }
  }

  const text = pending ? pendingLabel : label
  return (
    <AlertDialog.Root open onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={styles.backdrop} />
        <AlertDialog.Popup initialFocus={cancel} className={styles.modal} aria-busy={pending}>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          {!pending && <Alert>{failure}</Alert>}
          <form action={submit}>
            <ModalActions>
              <AlertDialog.Close
                ref={cancel}
                className={buttonClass('secondary')}
                disabled={pending}
              >
                Cancel
              </AlertDialog.Close>
              <ModalAction variant="danger" type="submit" pending={pending}>
                {text}
              </ModalAction>
            </ModalActions>
          </form>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
