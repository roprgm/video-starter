import { expect, test } from '@playwright/test'
import { createVideos } from '@app/video/server'
import { fileStorage } from '#server/storage/filesystem.ts'

test('retry a failed removal and sweep a late PUT without losing published media', async ({}, info) => {
  const storage = fileStorage(info.outputPath('storage'))
  if (!('upload' in storage)) {
    throw new Error('Expected local storage.')
  }
  const id = crypto.randomUUID()
  const low = `${id}/segment-1-1.m4s`
  const high = `${id}/segment-2-1.m4s`
  const record = {
    id,
    title: 'Clip',
    description: '',
    visibility: 'public',
    created: Date.now(),
    bytes: 10,
    duration: 12,
    heights: [480],
    pending: 2,
  }
  await storage.putJson(`catalog/${id}.json`, JSON.stringify(record))
  await storage.upload(low, new Response('low').body!)
  await storage.upload(high, new Response('high').body!)
  const api = createVideos({
    ...storage,
    async remove() {
      throw new Error('Storage unavailable')
    },
  })
  await expect(api.remove(id, true)).rejects.toThrow('Storage unavailable')
  const recovered = createVideos(storage)
  const keys = async () => (await storage.list(`${id}/`)).map(object => object.key)
  await recovered.cleanup()
  expect(await keys()).toEqual([low])

  await storage.upload(high, new Response('late').body!)
  const now = Date.now
  try {
    Date.now = () => now() + 26 * 3600_000
    await recovered.cleanup()
  } finally {
    Date.now = now
  }
  expect(await keys()).toEqual([low])
  expect((await recovered.get(id)).heights).toEqual([480])
  const scans: string[] = []
  await createVideos({
    ...storage,
    list(prefix) {
      scans.push(prefix)
      return storage.list(prefix)
    },
  }).cleanup()
  expect(scans).toEqual(['catalog/'])
})
