import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { buttonClass } from './button'
import { Alert } from './feedback'
import styles from './modal.module.css'

type ModalProps = {
  title: string
  busy?: boolean
  loading?: boolean
  close: () => void
  children: ReactNode
}

export function Modal({ title, busy = false, loading = false, close, children }: ModalProps) {
  function handleOpenChange(open: boolean) {
    if (!open) {
      close()
    }
  }

  return (
    <Dialog open dismissible={!busy} onOpenChange={handleOpenChange}>
      <DialogBackdrop className={styles.backdrop} />
      <DialogContent
        className={styles.modal}
        initialFocus="content"
        aria-busy={busy || loading}
      >
        <div className={styles.heading}>
          <DialogTitle>{title}</DialogTitle>
          <DialogClose
            className={buttonClass('icon')}
            aria-label="Close dialog"
            disabled={busy}
          >
            <X size={19} />
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}

type ConfirmActionProps = {
  action: () => Promise<void>
  label: string
  pendingLabel: string
}

export function ConfirmAction({ action, label, pendingLabel }: ConfirmActionProps) {
  return (
    <DialogClose
      action={action}
      className={buttonClass('danger')}
      render={(props, { pending, error }) => {
        const text = pending ? pendingLabel : label
        return (
          <>
            {error instanceof Error && <Alert>{error.message}</Alert>}
            <footer>
              <DialogClose className={buttonClass('secondary')}>Cancel</DialogClose>
              <button {...props}>{text}</button>
            </footer>
          </>
        )
      }}
    />
  )
}
