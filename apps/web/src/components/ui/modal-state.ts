import { useEffect, useLayoutEffect, type RefObject } from 'react'

let openModals = 0

export function hasOpenModal() {
  return openModals > 0
}

export function useRegisterModal() {
  useEffect(() => {
    openModals += 1
    return () => {
      openModals -= 1
    }
  }, [])
}

// Disabling or replacing a focused action inside a dialog can drop focus back to document.body.
export function useFocusFallback(
  target: RefObject<HTMLElement | null>,
  trigger: unknown,
  enabled = true,
) {
  useLayoutEffect(() => {
    if (enabled && document.activeElement === document.body) {
      target.current?.focus()
    }
  }, [enabled, target, trigger])
}
