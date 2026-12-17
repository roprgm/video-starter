import { X } from 'lucide-react'
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react'

type PopoverProps = {
  label: string
  trigger: ReactNode
  className?: string
  align?: 'left' | 'right'
  children: ReactNode
}

export function Popover({
  label,
  trigger,
  align = 'right',
  className = '',
  children,
}: PopoverProps) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  function select(event: MouseEvent<HTMLDivElement>) {
    event.currentTarget.hidePopover()
    button.current?.focus()
  }

  return (
    <div className="popover">
      <button
        type="button"
        ref={button}
        className={className}
        aria-label={label}
        popoverTarget={id}
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        className={`menu ${align}`}
        onBeforeToggle={event => setOpen(event.newState === 'open')}
        onClick={select}
      >
        {open && children}
      </div>
    </div>
  )
}

type ModalProps = {
  title: string
  busy: boolean
  loading?: boolean
  close: () => void
  children: ReactNode
}

export function Modal({ title, busy, loading = false, close, children }: ModalProps) {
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
      aria-label={title}
      aria-busy={pending}
      closedby={dismiss}
      onCancel={cancel}
    >
      <section className="modal">
        <div className="row">
          <h2 ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <button className="icon-btn" aria-label="Close dialog" disabled={busy} onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}

export function Alert({ children }: { children: string }) {
  if (!children) {
    return null
  }

  return (
    <p role="alert" className="error">
      {children}
    </p>
  )
}
