import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

// The first client render must match SSR. Later navigations are interactive immediately.
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
