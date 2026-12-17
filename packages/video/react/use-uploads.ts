import { useSyncExternalStore } from 'react'
import {
  getActiveCount,
  getPublicationRevision,
  getQueue,
  subscribe,
} from '#video/upload/queue.ts'

export function useQueue() {
  return useSyncExternalStore(subscribe, getQueue, getQueue)
}

export function useActiveCount() {
  return useSyncExternalStore(subscribe, getActiveCount, getActiveCount)
}

export function usePublications() {
  return useSyncExternalStore(subscribe, getPublicationRevision, getPublicationRevision)
}
