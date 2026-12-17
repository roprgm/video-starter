import { expect, test, type TestInfo } from '@playwright/test'
import { createVideos } from '@app/video/server'
import { fileStorage } from '#server/storage/filesystem.ts'

function request(body: object) {
  return new Request('http://localhost/', { method: 'POST', body: JSON.stringify(body) })
}

async function legacyUpload(info: TestInfo, published: boolean) {
  const storage = fileStorage(info.outputPath('storage'))
  if (!('upload' in storage)) {
    throw new Error('Expected local storage.')
  }
  const api = createVideos(storage)
  const id = crypto.randomUUID()
  const master = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1200000\nplaylist-1.m3u8\n'
  const video = {
    id,
    title: 'Legacy upload',
    description: '',
    visibility: 'public',
    created: Date.now(),
    bytes: 100,
    duration: 6,
    heights: published ? [480] : [],
    pending: published ? 2 : 1,
  }
  await storage.putJson(`catalog/${id}.json`, JSON.stringify(video))
  await storage.upload(`${id}/master-1.m3u8`, new Response(master).body!)
  for (const name of [
    'poster.jpg',
    'timeline.vtt',
    'sheet-0.jpg',
    'playlist-1.m3u8',
    'init-1.m4s',
    'segment-1-1.m4s',
    'playlist-2.m3u8',
    'init-2.m4s',
    'segment-2-1.m4s',
    'master-2.m3u8',
  ]) {
    await storage.upload(`${id}/${name}`, new Response(name).body!)
  }
  return { api, id, master, storage }
}

test('resume a legacy upload without overwriting its published quality', async ({}, info) => {
  const { api, id, master } = await legacyUpload(info, true)
  expect((await api.pending(id)).master).toBe(master)
  await expect(api.sign(id, request({ name: 'segment-1-1.m4s', size: 10 }))).rejects.toMatchObject({
    status: 400,
  })
  expect((await api.media(id, 'playlist-2.m3u8')).status).toBe(404)
  const published = await api.complete(
    id,
    request({ heights: [480, 1080], segments: [1], sheets: 1, duration: 6 }),
  )
  expect(published.heights).toEqual([480, 1080])
  expect(published.pending).toBeUndefined()
  expect(await (await api.media(id, 'master.m3u8')).text()).toBe('master-2.m3u8')
  expect(await (await api.media(id, 'master-1.m3u8')).text()).toBe(master)
})

test('discard superseded files from an unpublished legacy pass', async ({}, info) => {
  const { api, id, storage } = await legacyUpload(info, false)
  await storage.upload(`${id}/segment-1-2.m4s`, new Response('old').body!)
  const published = await api.complete(
    id,
    request({ heights: [480, 1080], segments: [1, 1], sheets: 1, duration: 6 }),
  )
  const objects = await storage.list(`${id}/`)
  expect(objects.map(file => file.key)).not.toContain(`${id}/master-1.m3u8`)
  expect(objects.map(file => file.key)).not.toContain(`${id}/segment-1-2.m4s`)
  expect(published.bytes).toBe(objects.reduce((sum, file) => sum + file.size, 0))
})
