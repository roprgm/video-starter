import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type ReactNode, type SyntheticEvent } from 'react'
import { Button } from './button'
import styles from './modal.module.css'

type ModalProps = {
  title: string
  busy: boolean
  loading?: boolean
  close: () => void
  children: ReactNode
}

export function Modal({ title, busy, loading = false, close, children }: ModalProps) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const pending = busy || loading
  const dismiss = busy ? 'none' : 'any'

  function cancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (busy) {
      event.preventDefault()
      return
    }
    close()
  }

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => {
      element.close()
      // If the opener disappeared, Chrome can leave focus inside the closing dialog.
      const focused = document.activeElement
      if (focused === document.body || element.contains(focused)) {
        element.closest('main')?.focus({ preventScroll: true })
      }
    }
  }, [])

  useLayoutEffect(() => {
    // Disabling or replacing the action button can leave focus outside the dialog.
    if (document.activeElement === document.body) {
      heading.current?.focus()
    }
  }, [pending])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-busy={pending}
      closedby={dismiss}
      onCancel={cancel}
    >
      <section className={styles.modal}>
        <div className={styles.heading}>
          <h2 id={titleId} ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <Button variant="icon" aria-label="Close dialog" disabled={busy} onClick={close}>
            <X size={19} />
          </Button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
