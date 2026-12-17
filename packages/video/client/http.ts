export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

type Options = {
  method?: string
  body?: unknown
  signal?: AbortSignal
  headers?: Record<string, string>
}

export async function request<T>(
  url: string,
  { method = 'GET', body, signal, headers }: Options = {},
) {
  const timeout = AbortSignal.timeout(30000)
  try {
    const response = await fetch(url, {
      method,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: body ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new ApiError(
        response.status,
        data?.error || `Request failed (HTTP ${response.status}).`,
      )
    }
    const data: T = await response.json()
    return { data, headers: response.headers }
  } catch (reason) {
    const timedOut = reason instanceof Error && reason.name === 'TimeoutError'
    if (!(reason instanceof TypeError) && !timedOut) {
      throw reason
    }
    const editing = method === 'PATCH' || method === 'DELETE'
    const help = editing
      ? 'Your changes may have gone through. Verify the saved version before trying again.'
      : 'Check your connection and try again.'
    throw new Error(`No confirmation from the server. ${help}`, { cause: reason })
  }
}

export async function api<T>(url: string, options?: Options) {
  const { data } = await request<T>(url, options)
  return data
}

export function message(reason: unknown) {
  if (reason instanceof Error) {
    return reason.message
  }
  return 'Something went wrong. Please try again.'
}

export async function retry<T>(task: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await task()
    } catch (reason) {
      if (
        attempt === 3 ||
        (reason instanceof ApiError &&
          reason.status < 500 &&
          ![403, 408, 409, 429].includes(reason.status))
      ) {
        throw reason
      }
      await new Promise(resolve =>
        setTimeout(resolve, 500 * 2 ** attempt + Math.random() * 200),
      )
    }
  }
}
