import { expect, test, type Page } from '@playwright/test'
import { playAndOpenQuality } from './playback'
import { videoFile } from './upload'

async function posterRed(page: Page, path: string | null, x: number) {
  return page.evaluate(async ({ url, x }) => {
    const response = await fetch(url)
    const poster = await createImageBitmap(await response.blob())
    const context = new OffscreenCanvas(100, 50).getContext('2d')!
    context.drawImage(poster, 0, 0, 100, 50)
    poster.close()
    return context.getImageData(x, 25, 1, 1).data[0]
  }, { url: `/api/admin${path}/poster.jpg`, x })
}

test('drop files locally and publish only the chosen high resolution', async ({
  page,
  request,
}) => {
  await page.goto('/uploads')
  await expect(page.getByRole('button', { name: 'Select videos' })).toBeEnabled()
  await expect(page.getByRole('combobox', { name: 'Visibility' })).toHaveCount(0)
  const clip = await videoFile(page, 'coast.mp4', 0.5)
  const writes: string[] = []
  page.context().on('request', request => {
    if (request.method() !== 'GET') {
      writes.push(request.url())
    }
  })
  const transfer = await page.evaluateHandle(
    bytes => {
      const data = new DataTransfer()
      data.items.add(new File([new Uint8Array(bytes)], 'coast.mp4', { type: 'video/mp4' }))
      data.items.add(new File(['broken'], 'invalid.mp4', { type: 'video/mp4' }))
      return data
    },
    [...clip.buffer],
  )
  await page.getByRole('heading', { name: 'Uploads' }).dispatchEvent('drop', { dataTransfer: transfer })
  const review = page.getByRole('region', { name: 'Upload queue' })
  await expect(review).toContainText('1280 × 720')
  await expect(review).toContainText('0:12')
  await expect(review.getByRole('alert')).toBeVisible()
  const low = review.getByRole('checkbox', { name: '480p' })
  const high = review.getByRole('checkbox', { name: '720p' })
  await expect(low).toBeChecked()
  await expect(high).toBeChecked()
  await high.uncheck()
  await low.uncheck()
  await expect(
    review.getByRole('alert').filter({ hasText: 'Select a resolution' }),
  ).toBeVisible()
  await high.check()
  await review.getByRole('button', { name: 'Edit video coast.mp4' }).click()
  const slider = page.getByRole('slider', { name: 'Thumbnail time' })
  await expect(slider).toBeEnabled()
  await page.getByRole('button', { name: 'Play preview' }).click()
  await expect
    .poll(() => page.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime))
    .toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pause preview' }).click()
  await slider.press('End')
  await page.getByRole('button', { name: 'Use frame' }).click()
  await page.getByLabel('Title', { exact: true }).fill('Sunset coast')
  await page.getByLabel('Description').fill('Evening light')
  await page.mouse.click(2, 2)
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(review).toContainText('Sunset coast')
  expect(writes).toEqual([])
  await page.getByRole('button', { name: 'Upload 1 video' }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  const path = await page.getByRole('link', { name: 'View video' }).getAttribute('href')
  const result = await request.get('/api/admin' + path)
  expect(await result.json()).toMatchObject({
    title: 'Sunset coast',
    description: 'Evening light',
    heights: [720],
  })
  // The moving rectangle only reaches the right side in the selected final frame.
  expect(await posterRed(page, path, 80)).toBeGreaterThan(140)
  const timeline = await request.get(`/api/admin${path}/timeline.vtt`)
  expect(await timeline.text()).toContain('00:00:11.000 --> 00:00:12.000')
  await expect(page.getByText('1 of 1 ready')).toBeVisible()
  await expect(review).toContainText('invalid.mp4')
  expect(await page.evaluate(() => window.dispatchEvent(new Event('beforeunload', {
    cancelable: true,
  })))).toBe(true)
  await review.getByRole('button', { name: 'Remove invalid.mp4' }).click()
  await expect(review.getByRole('listitem')).toHaveCount(1)

  await page.getByRole('link', { name: 'View video' }).click()
  await playAndOpenQuality(page)
  await expect(page.getByRole('menuitemradio', { name: /Auto/ })).toBeChecked()
  const highQuality = page.getByRole('menuitemradio', { name: '720p', exact: true })
  await highQuality.click()
  await expect(page.getByRole('menuitem', { name: 'Quality 720p' })).toBeVisible()
  await page.reload()
  await playAndOpenQuality(page)
  await expect(highQuality).toBeChecked()
})

test('pause and resume a low-only upload without adding another quality', async ({
  page,
  request,
}) => {
  await page.goto('/uploads')
  const blocked = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.context().route(
    '**/sign',
    async route => {
      blocked.resolve()
      await release.promise
      await route.abort()
    },
    { times: 1 },
  )
  await page.locator('input[type=file]').setInputFiles(await videoFile(page, 'cut.mp4', 25, 2))
  await page.getByRole('button', { name: 'Edit video cut.mp4' }).click()
  const slider = page.getByRole('slider', { name: 'Thumbnail time' })
  await expect(slider).toBeEnabled()
  await slider.fill('11.5')
  await page.getByRole('button', { name: 'Use frame' }).click()
  await expect(page.getByText('0:11.48', { exact: true })).toBeVisible()
  const media = page.locator('video')
  await expect(media).toHaveJSProperty('currentTime', 13.5)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('button', { name: 'Edit video cut.mp4' }).click()
  await expect(media).toHaveJSProperty('currentTime', 13.48)
  await slider.fill('1')
  await page.getByRole('button', { name: 'Play preview' }).click()
  await page.getByRole('button', { name: 'Pause preview' }).click()
  await slider.fill('0.25')
  await expect(page.locator('video')).toHaveJSProperty('currentTime', 2.25)
  await page.getByRole('button', { name: 'Use frame' }).click()
  await expect(page.getByText('0:00.24', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('checkbox', { name: '720p' }).uncheck()
  await page.getByRole('button', { name: 'Upload 1 video' }).click()
  await blocked.promise
  await page.getByRole('button', { name: 'Pause' }).click()
  release.resolve()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  const path = await page.getByRole('link', { name: 'View video' }).getAttribute('href')
  const result = await request.get('/api/admin' + path)
  expect((await result.json()).heights).toEqual([480])
  // At 25 fps the first dark frame starts at 0.24 s, exactly where the intro ends.
  expect(await posterRed(page, path, 50)).toBeLessThan(80)
})

test('manual preview saves the latest frame after rapid seeks', async ({ page }) => {
  await page.goto('/uploads')
  await page.locator('input[type=file]').setInputFiles(await videoFile(page))
  const edit = page.getByRole('button', { name: 'Edit video fixture.mp4' })
  await edit.click()
  await page.locator('video').evaluate((video: HTMLVideoElement) => {
    video.src = 'data:video/mp4,unsupported'
  })
  await expect(page.getByText('Playback unavailable.', { exact: false })).toBeVisible()
  const slider = page.getByRole('slider', { name: 'Thumbnail time' })
  const choose = page.getByRole('button', { name: 'Use frame' })
  await expect(choose).toBeEnabled()
  for (const time of ['5', '1', '8', '2', '10']) {
    await slider.fill(time)
  }
  await choose.click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await edit.click()
  await expect(slider).toHaveValue('10')
})

test('trim, rotate and reframe a clip before publishing both qualities with audio', async ({
  page,
  request,
}) => {
  await page.goto('/uploads')
  const clip = await videoFile(page)
  await page.locator('input[type=file]').setInputFiles(clip)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const slider = (name: string) => page.getByRole('slider', { name, exact: true })
  await button('Edit video fixture.mp4').click()
  await expect(slider('Trim start')).toBeEnabled()
  await button('Rotate clockwise').click()
  await button('4:5').click()
  const crop = slider('Video position')
  const box = (await crop.boundingBox())!
  const x = box.x + box.width / 2
  await page.mouse.move(x, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, box.y + box.height * 0.8, { steps: 6 })
  await page.mouse.up()
  await expect(crop).toHaveAttribute('aria-valuenow', '100')
  await expect(button('Play preview')).toBeVisible()
  for (let i = 0; i < 3; i++) {
    await slider('Trim start').press('Shift+ArrowRight')
    await slider('Trim end').press('Shift+ArrowLeft')
  }
  await expect(slider('Trim start')).toHaveAttribute('aria-valuenow', '3')
  await expect(button('Save changes')).toBeEnabled()
  await expect(page.getByRole('img', { name: 'Selected thumbnail' })).toBeVisible()
  await slider('Thumbnail time').fill('4')
  await button('Use frame').click()
  await button('Save changes').click()
  await expect(page.getByText('720 × 900')).toBeVisible()
  await button('Edit video fixture.mp4').click()
  await expect(slider('Thumbnail time')).toHaveValue('4')
  await button('Reset').click()
  await expect(button('Original')).toHaveAttribute('aria-pressed', 'true')
  await button('Cancel').click()

  const first = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  await page.route('**/sign', async route => {
    first.resolve()
    await release.promise
    await route.abort()
  }, { times: 1 })
  await button('Upload 1 video').click()
  await first.promise
  await button('Pause').click()
  release.resolve()
  await page.reload()
  await page.locator('li input[type=file]').setInputFiles(clip)
  const link = page.getByRole('link', { name: 'View video' })
  await expect(link).toBeVisible({ timeout: 35000 })
  const path = await link.getAttribute('href')
  const base = '/api/admin' + path
  const result = await request.get(base)
  expect(await result.json()).toMatchObject({ duration: 6, heights: [480, 720] })
  const manifest = await (await request.get(base + '/master.m3u8')).text()
  expect(manifest).toContain('RESOLUTION=720x900')
  expect(manifest).toContain('RESOLUTION=480x600')
  expect(manifest).toContain('TYPE=AUDIO')
  const playlists = manifest.match(/playlist-\d+\.m3u8/g) ?? []
  expect(playlists).toHaveLength(3)
  for (const name of playlists) {
    const playlist = await (await request.get(base + '/' + name)).text()
    const segments = Array.from(playlist.matchAll(/#EXTINF:([\d.]+)/g), match => Number(match[1]))
    const seconds = segments.reduce((sum, duration) => sum + duration, 0)
    expect(Math.abs(seconds - 6), name).toBeLessThan(0.1)
  }
  const timeline = await (await request.get(base + '/timeline.vtt')).text()
  expect(timeline.match(/-->/g)).toHaveLength(6)
  // At 4s the moving bar is centered after clockwise rotation and top-aligned crop.
  expect(await posterRed(page, path, 50)).toBeGreaterThan(140)
  expect(await posterRed(page, path, 80)).toBeLessThan(80)
})

test('trim grips follow pointer movement from the grab point on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/uploads')
  await page.locator('input[type=file]').setInputFiles(await videoFile(page))
  await page.getByRole('checkbox', { name: '480p' }).uncheck()
  const edit = page.getByRole('button', { name: 'Edit video fixture.mp4' })
  await edit.click()
  const track = page.getByRole('slider', { name: 'Thumbnail time' })
  await expect(track).toBeEnabled()
  const { width } = (await track.boundingBox())!
  for (const [label, direction] of [['Trim start', 1], ['Trim end', -1]] as const) {
    const handle = page.getByRole('slider', { name: label })
    const bounds = (await handle.boundingBox())!
    const x = Math.round(bounds.x + bounds.width / 2)
    const y = Math.round(bounds.y + bounds.height / 2)
    const initial = Number(await handle.getAttribute('aria-valuenow'))
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + direction * 30, y, { steps: 4 })
    await page.mouse.up()
    const value = Number(await handle.getAttribute('aria-valuenow'))
    expect(value).toBeCloseTo(initial + direction * 30 / width * 12, 2)
  }
  const save = page.getByRole('button', { name: 'Save changes' })
  await page.getByRole('button', { name: '9:16' }).click()
  const crop = page.getByRole('slider', { name: 'Video position' })
  await crop.press('Shift+ArrowLeft')
  await expect(crop).toHaveAttribute('aria-valuenow', '40')
  await save.click()
  await expect(page.getByText('404 × 720')).toBeVisible()
  await edit.click()
  await expect(crop).toHaveAttribute('aria-valuenow', '40')
  await page.getByRole('button', { name: 'Original' }).click()
  await save.click()
  await expect(page.getByRole('checkbox', { name: '480p' })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: '720p' })).toBeChecked()
})
