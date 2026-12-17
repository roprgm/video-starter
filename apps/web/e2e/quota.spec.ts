import { expect, test } from '@playwright/test'
import { createVideos } from '@app/video/server'
import { fileStorage } from '#server/storage/filesystem.ts'

test('reserve storage across concurrent uploads and free it on cancellation', async ({}, info) => {
  const storage = fileStorage(info.outputPath('storage'))
  const api = createVideos(storage, '100')
  const url = 'http://localhost/api/admin/videos'
  const create = () =>
    api.create(
      new Request(url, {
        method: 'POST',
        body: JSON.stringify({ title: 'Clip', description: '', visibility: 'private' }),
      }),
    )
  const sign = (id: string, size: number, name = 'poster.jpg') =>
    api.sign(
      id,
      new Request(url + '/' + id + '/sign', {
        method: 'POST',
        body: JSON.stringify({ name, size }),
      }),
    )
  const videos = await Promise.all([create(), create()])
  const results = await Promise.allSettled(videos.map(video => sign(video.id, 60)))
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const first = videos[results.findIndex(result => result.status === 'fulfilled')]
  const other = videos.find(video => video !== first)!
  await sign(first.id, 60)
  await sign(first.id, 30, 'segment-3-1.m4s')
  await expect(sign(other.id, 11)).rejects.toMatchObject({ status: 413 })
  expect(await api.usage()).toEqual({ used: 90, capacity: 100 })
  await api.remove(first.id)
  await sign(other.id, 100)
  expect(await api.usage()).toEqual({ used: 100, capacity: 100 })
})
