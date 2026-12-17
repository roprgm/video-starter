import { useEffect, useState } from 'react'
import { ApiError, message } from '#video/client/http.ts'

type Load<T> = (signal: AbortSignal) => Promise<T>
type Result<T> = { data?: T; error?: string }
type State<T> = Result<T> & { load: Load<T>; revision: number; initial?: T }

function isTransient(reason: unknown) {
  return (
    !(reason instanceof ApiError) ||
    reason.status >= 500 ||
    reason.status === 408 ||
    reason.status === 429
  )
}

export function useData<T>(
  load: Load<T>,
  revision: number,
  initial?: T,
): Result<T> & { loading: boolean } {
  const [result, setResult] = useState<State<T>>({
    load,
    revision,
    initial,
    data: initial,
  })

  if (initial !== undefined && initial !== result.initial) {
    setResult({ load, revision, initial, data: initial })
  }

  const current = result.load === load
  const pending = result.data === undefined && result.error === undefined
  const loading = !current || result.revision !== revision || pending

  useEffect(() => {
    if (!loading) {
      return
    }
    const controller = new AbortController()
    load(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setResult({ load, revision, initial, data })
        }
      })
      .catch(reason => {
        if (!controller.signal.aborted) {
          setResult(previous => ({
            load,
            revision,
            initial,
            error: message(reason),
            data: previous.load === load && isTransient(reason) ? previous.data : undefined,
          }))
        }
      })
    return () => controller.abort()
  }, [load, revision, initial, loading])

  if (!current) {
    return { loading: true }
  }
  return { data: result.data, error: result.error, loading }
}
