import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { Button, buttonClass } from './button'
import styles from './modal.module.css'

type ModalProps = {
  title: string
  wide?: boolean
  disablePointerDismissal?: boolean
  busy: boolean
  loading?: boolean
  close: () => void
  children: ReactNode
}

export function ModalAction(props: Omit<ComponentProps<typeof Button>, 'className'>) {
  return <Button className={styles.submit} {...props} />
}

export function ModalActions({ children }: { children: ReactNode }) {
  return <footer className={styles.actions}>{children}</footer>
}

export function Modal({
  title,
  wide,
  disablePointerDismissal,
  busy,
  loading = false,
  close,
  children,
}: ModalProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const pending = busy || loading

  // Disabling or replacing the action button can leave focus outside the dialog.
  useLayoutEffect(() => {
    if (document.activeElement === document.body) {
      heading.current?.focus()
    }
  }, [pending])

  function handleOpenChange(open: boolean, details: Dialog.Root.ChangeEventDetails) {
    if (busy) {
      details.cancel()
    } else if (!open) {
      close()
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={handleOpenChange}
      disablePointerDismissal={disablePointerDismissal}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={styles.backdrop} />
        <Dialog.Popup
          className={styles.modal}
          data-wide={wide || undefined}
          initialFocus={heading}
          aria-busy={pending}
        >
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
