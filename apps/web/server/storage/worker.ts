import type { R2Bucket } from '@cloudflare/workers-types'
import { r2Storage } from './r2'
import { hasS3Settings, s3Storage, type S3Env } from './s3'

export type StorageEnv = S3Env & {
  STORAGE?: R2Bucket
  STORAGE_PROVIDER?: string
}

export function workerStorage(env: StorageEnv) {
  const provider = env.STORAGE_PROVIDER ?? (hasS3Settings(env) ? 's3' : 'r2')
  if (provider === 's3') {
    return s3Storage(env)
  }
  if (provider !== 'r2') {
    throw new Error('STORAGE_PROVIDER must be r2 or s3.')
  }
  const bucket = env.STORAGE
  if (!bucket) {
    throw new Error('Bind an R2 bucket as STORAGE in wrangler.jsonc or configure S3.')
  }
  return r2Storage(bucket)
}
