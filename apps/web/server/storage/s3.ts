import {
  DeleteObjectsCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
  paginateListObjectsV2,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { Storage, StoredObject } from '@app/video/server'

const settings = [
  'S3_BUCKET',
  'S3_ENDPOINT',
  'S3_REGION',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PREFIX',
] as const
export type S3Env = Partial<Record<(typeof settings)[number], string>>

export function hasS3Settings(env: S3Env) {
  return settings.some(key => env[key])
}

function folder(name = '') {
  if (name && !/^[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error(
      'S3_PREFIX must be one folder name using letters, digits, dashes or underscores.',
    )
  }
  return name && `${name}/`
}

export function s3Storage(env: S3Env): Storage & { matches(other: S3Env): boolean } {
  const {
    S3_ENDPOINT: endpoint,
    S3_BUCKET: Bucket,
    S3_REGION,
    S3_ACCESS_KEY_ID: accessKeyId,
    S3_SECRET_ACCESS_KEY: secretAccessKey,
    S3_PREFIX,
  } = env
  if (!Bucket || !endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('Incomplete S3 configuration. Check the required settings in .env.example.')
  }
  const root = folder(S3_PREFIX)
  function scoped(key: string) {
    if (key.startsWith('/') || key.split('/').some(part => part === '.' || part === '..')) {
      throw new Error('Invalid storage key.')
    }
    return root + key
  }
  const client = new S3Client({
    endpoint,
    region: S3_REGION || 'auto',
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  return {
    matches(other) {
      return (
        other.S3_ENDPOINT === endpoint &&
        other.S3_BUCKET === Bucket &&
        other.S3_REGION === S3_REGION &&
        other.S3_ACCESS_KEY_ID === accessKeyId &&
        other.S3_SECRET_ACCESS_KEY === secretAccessKey &&
        other.S3_PREFIX === S3_PREFIX
      )
    },
    async get(key) {
      try {
        const { Body, ETag, ContentLength } = await client.send(
          new GetObjectCommand({ Bucket, Key: scoped(key) }),
        )
        if (!Body || !ETag) {
          throw new Error('Incomplete object response.')
        }
        const headers = new Headers({ ETag })
        if (ContentLength !== undefined) {
          headers.set('Content-Length', String(ContentLength))
        }
        return new Response(Body.transformToWebStream(), { headers })
      } catch (error) {
        if (error instanceof S3ServiceException && error.name === 'NoSuchKey') {
          return undefined
        }
        throw error
      }
    },
    async putImage(key, Body) {
      await client.send(
        new PutObjectCommand({
          Bucket,
          Key: scoped(key),
          Body,
          ContentType: 'image/jpeg',
        }),
      )
    },
    async putJson(key, Body, etag) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key: scoped(key),
            Body,
            ContentType: 'application/json',
            ...(etag ? { IfMatch: etag } : { IfNoneMatch: '*' }),
          }),
        )
        return true
      } catch (error) {
        if (
          error instanceof S3ServiceException &&
          (error.$metadata.httpStatusCode === 412 ||
            error.name === 'ConditionalRequestConflict')
        ) {
          return false
        }
        throw error
      }
    },
    async list(prefix) {
      const Prefix = scoped(prefix)
      const objects: StoredObject[] = []
      for await (const page of paginateListObjectsV2({ client }, { Bucket, Prefix })) {
        for (const { Key, Size, ETag } of page.Contents ?? []) {
          if (Key?.startsWith(Prefix) && ETag && Size !== undefined) {
            objects.push({ key: Key.slice(root.length), etag: ETag, size: Size })
          }
        }
      }
      return objects
    },
    async remove(keys) {
      for (let i = 0; i < keys.length; i += 1000) {
        const Objects = keys.slice(i, i + 1000).map(key => ({ Key: scoped(key) }))
        const result = await client.send(
          new DeleteObjectsCommand({ Bucket, Delete: { Objects, Quiet: true } }),
        )
        if (result.Errors?.length) {
          throw new Error('Some objects could not be removed.')
        }
      }
    },
    sign(key, method, type, size) {
      const Key = scoped(key)
      const expiresIn = 300
      if (method === 'GET') {
        return getSignedUrl(client, new GetObjectCommand({ Bucket, Key }), { expiresIn })
      }
      const command = new PutObjectCommand({
        Bucket,
        Key,
        ContentType: type,
        ContentLength: size,
      })
      return getSignedUrl(client, command, {
        expiresIn,
        signableHeaders: new Set(['content-type', 'content-length']),
      })
    },
  }
}
