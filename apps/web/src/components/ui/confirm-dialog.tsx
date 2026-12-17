import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui-sdk/react/alert-dialog'
import { buttonClass } from './button'
import { Alert } from './feedback'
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
  function handleOpenChange(open: boolean) {
    if (!open) {
      close()
    }
  }

  return (
    <AlertDialog open onOpenChange={handleOpenChange} pendingAnnouncement={pendingLabel}>
      <AlertDialogBackdrop className={styles.backdrop} />
      <AlertDialogContent className={styles.modal}>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <AlertDialogClose
          action={action}
          className={buttonClass('danger')}
          render={(props, { pending, error }) => {
            const text = pending ? pendingLabel : label
            return (
              <>
                {error instanceof Error && <Alert>{error.message}</Alert>}
                <footer>
                  <AlertDialogClose className={buttonClass('secondary')}>
                    Cancel
                  </AlertDialogClose>
                  <button {...props}>{text}</button>
                </footer>
              </>
            )
          }}
        />
      </AlertDialogContent>
    </AlertDialog>
  )
}
