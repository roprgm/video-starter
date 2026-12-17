import { AlertDialog } from '@base-ui/react/alert-dialog'
import { useActionState, useRef } from 'react'
import { Button, buttonClass } from './button'
import { Alert } from './feedback'
import { useFocusFallback, useRegisterModal } from './modal-state'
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

  useRegisterModal()
  useFocusFallback(cancel, failure, !pending && Boolean(failure))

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
        <AlertDialog.Popup className={styles.modal} aria-busy={pending}>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          {!pending && <Alert>{failure}</Alert>}
          <form action={submit}>
            <footer className={styles.footer}>
              <AlertDialog.Close
                ref={cancel}
                className={buttonClass('secondary')}
                disabled={pending}
              >
                Cancel
              </AlertDialog.Close>
              <Button
                variant="danger"
                type="submit"
                className={styles.primaryAction}
                pending={pending}
              >
                {text}
              </Button>
            </footer>
          </form>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
