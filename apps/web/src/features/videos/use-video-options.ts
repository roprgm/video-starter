import { usePublications } from '@app/video/react/upload'
import { useRouteLoaderData } from 'react-router'
import type { loader } from '@/root'

export function useVideoOptions<T>(admin: boolean, initial: T) {
  const snapshot = useRouteLoaderData<typeof loader>('root')
  const revision = usePublications()
  return { admin, revision, initial: snapshot?.revision === revision ? initial : undefined }
}
