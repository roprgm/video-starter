import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { buttonClass } from './button'
import { useFocusFallback, useRegisterModal } from './modal-state'
import styles from './modal.module.css'

export function ModalFooter({ children }: { children: ReactNode }) {
  return <footer className={styles.footer}>{children}</footer>
}

type ModalProps = {
  title: string
  busy: boolean
  loading?: boolean
  close: () => void
  children: ReactNode
}

export function Modal({ title, busy, loading = false, close, children }: ModalProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const pending = busy || loading

  useRegisterModal()
  useFocusFallback(heading, pending)

  function handleOpenChange(open: boolean, details: Dialog.Root.ChangeEventDetails) {
    if (busy) {
      details.cancel()
    } else if (!open) {
      close()
    }
  }

  return (
    <Dialog.Root open onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Popup className={styles.modal} initialFocus={heading} aria-busy={pending}>
          <div className={styles.heading}>
            <Dialog.Title ref={heading} tabIndex={-1}>
              {title}
            </Dialog.Title>
            <Dialog.Close
              className={buttonClass('icon')}
              aria-label="Close dialog"
              disabled={busy}
            >
              <X size={19} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
