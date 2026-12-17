export type StoredObject = {
  key: string
  size: number
  etag: string
}

export type Storage = {
  get(key: string): Promise<Response | undefined>
  putImage(key: string, data: Uint8Array): Promise<void>
  putJson(key: string, value: string, etag?: string): Promise<boolean>
  list(prefix: string): Promise<StoredObject[]>
  remove(keys: string[]): Promise<void>
} & (
  | { sign(key: string, method: 'GET' | 'PUT', type: string, size?: number): Promise<string> }
  | { upload(key: string, body: ReadableStream<Uint8Array>): Promise<void> }
)
