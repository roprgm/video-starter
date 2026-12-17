import { expect, test, type Route } from '@playwright/test'
import { uploadPublicVideo, videoFile } from './upload'

test('the workspace menu stays anchored below the avatar', async ({ page }) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Workspace menu' })
  await expect(trigger).toBeEnabled()
  await trigger.press('Enter')
  const menu = page.getByRole('menu', { name: 'Workspace menu' })
  await expect(menu.getByRole('menuitem', { name: 'Video library' })).toBeFocused()

  const button = (await trigger.boundingBox())!
  const bounds = (await menu.boundingBox())!
  const gap = bounds.y - (button.y + button.height)
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThan(button.height)
  expect(bounds.x + bounds.width).toBeCloseTo(button.x + button.width, 0)

  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: 'Uploads' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.getByRole('heading', { name: /Video library/ }).click()
  await expect(menu).toBeHidden()
})

test('studio tabs open without waiting for the network', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Workspace menu' })).toBeEnabled()
  const search = page.getByLabel('Search videos')
  await search.fill('Winter')
  const requests: string[] = []
  await page.route('**/*', route => {
    requests.push(new URL(route.request().url()).pathname)
    return route.abort()
  })
  await page.getByRole('link', { name: 'Upload video', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Select videos' })).toBeEnabled()
  expect(requests).toEqual([])

  await page.getByRole('link', { name: 'Library', exact: true }).click()
  await expect(search).toHaveValue('Winter')
  await expect(page.getByRole('alert')).toBeVisible()
  expect(requests).toEqual(['/api/admin/videos'])
})

test('the saved library layout is present before JavaScript loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Workspace menu' })).toBeEnabled()
  const list = page.getByRole('button', { name: 'List view' })
  await list.click()
  await page.route(/\.js(\?|$)/, route => route.abort())
  await page.reload()
  await expect(list).toHaveAttribute('aria-pressed', 'true')
})

test('the library includes uploads published during navigation', async ({ page }) => {
  const title = crypto.randomUUID()
  const complete = Promise.withResolvers<Route>()
  await page.context().route('**/complete', route => complete.resolve(route), { times: 1 })
  await page.goto('/uploads')
  await page.locator('input[type=file]').setInputFiles(await videoFile(page, `${title}.mp4`))
  const publication = await complete.promise

  const pending = Promise.withResolvers<Route>()
  await page.route('**/api/admin/videos', route => pending.resolve(route), { times: 1 })
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  const request = await pending.promise
  const stale = await request.fetch()
  await publication.continue()
  const card = page.getByRole('link', { name: `Play ${title}` })
  await expect(card).toBeVisible({ timeout: 35000 })
  await request.fulfill({ response: stale })
  await expect(card).toBeVisible()
})

test('returning before a video loads keeps the library controls', async ({ page }) => {
  const title = `Island ${crypto.randomUUID()}`
  await uploadPublicVideo(page, `${title}.mp4`)
  await page.goto('/')
  await expect(page.getByLabel('Filter by visibility, All videos')).toBeEnabled()
  const result = await page.evaluate(async ({ path, title }) => {
    const { agent }: typeof import('./agent') = await import(path)
    return agent.act({
      steps: [
        { ref: 'Search videos', action: 'setValue', args: [title] },
        { ref: 'Filter by visibility', action: 'press', args: ['Public'] },
        { ref: 'Sort videos', action: 'press', args: ['Oldest first'] },
      ],
    })
  }, { path: '/e2e/agent.ts', title })
  expect(result).toMatchObject({ ok: true })

  const pending = Promise.withResolvers<Route>()
  await page.route(/\.data(\?|$)/, route => pending.resolve(route), { times: 1 })
  await page.getByRole('link', { name: `Play ${title}` }).click()
  const navigation = await pending.promise
  await page.getByRole('link', { name: 'Video library' }).click()
  await navigation.abort()
  await expect(page.getByLabel('Search videos')).toHaveValue(title)
  await expect(page.getByLabel('Filter by visibility, Public')).toBeVisible()
  await expect(page.getByLabel('Sort videos, Oldest first')).toBeVisible()
})

test('upload, seek, change quality and manage sharing', async ({ page }) => {
  const publish = Promise.withResolvers<void>()
  await page.context().route('**/complete', async route => {
    if (route.request().postDataJSON().layer === 2) {
      await publish.promise
    }
    await route.continue()
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Upload video' }).click()
  const clip = await videoFile(page)
  const file = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Select videos' }).click()
  await (await file).setFiles(clip)
  const detailRequests: string[] = []
  page.on('request', request => {
    const path = new URL(request.url()).pathname
    if (request.method() === 'GET' && /^\/api\/admin\/videos\/[^/]+$/.test(path)) {
      detailRequests.push(path)
    }
  })
  await page.getByRole('link', { name: 'View video' }).click({ timeout: 35000 })

  const media = page.locator('video')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(() => media.evaluate((video: HTMLVideoElement) => video.currentTime))
    .toBeGreaterThan(0)
  expect(detailRequests).toHaveLength(0)
  await page.keyboard.press('k')
  await expect(media).toHaveJSProperty('paused', true)
  const pausedAt = await media.evaluate((video: HTMLVideoElement) => video.currentTime)
  const details = new URL(page.url()).pathname
  await page.route(`**/api/admin${details}`, route => route.fulfill({ status: 503 }), {
    times: 1,
  })
  publish.resolve()
  await expect(page.getByRole('alert')).toContainText('Could not refresh')
  await expect(media).toHaveJSProperty('currentTime', pausedAt)
  const refreshed = page.waitForResponse('**/master.m3u8')
  await page.getByRole('button', { name: 'Try again' }).click()
  await refreshed
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect
    .poll(() =>
      media.evaluate((video: HTMLVideoElement) => [
        video.paused,
        video.readyState >= 2 && !video.seeking,
        video.currentTime,
      ]),
    )
    .toEqual([true, true, expect.closeTo(pausedAt, 3)])
  await expect(page.locator('.media-poster')).toHaveCSS('opacity', '0')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('menuitem', { name: /Quality/ }).click()
  await expect(page.getByRole('menuitemradio', { name: /Auto/ })).toBeChecked()
  await expect(page.getByRole('menuitemradio', { name: '720p', exact: true })).toBeVisible()
  await page.getByRole('menuitemradio', { name: '480p', exact: true }).click()
  const timeline = page.locator('.media-time-slider')
  const bounds = (await timeline.boundingBox())!
  const point = { x: bounds.width * 0.6, y: bounds.height / 2 }
  await timeline.hover({ position: point })
  const preview = page.locator('img[src*="sheet-0.jpg"]')
  await expect(preview).toBeVisible()
  await expect
    .poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await timeline.click({ position: point })
  await expect
    .poll(() =>
      media.evaluate((video: HTMLVideoElement) => [
        video.currentTime > 5 && !video.seeking,
        video.videoHeight,
      ]),
    )
    .toEqual([true, 480])

  const publicLink = page.url().replace('/videos/', '/watch/')
  const viewer = await page.context().newPage()
  await viewer.goto(publicLink)
  await expect(viewer.getByText('This video is private.')).toBeVisible()
  await page.getByRole('button', { name: 'Actions for fixture' }).click()
  await page.getByText('Edit details').click()
  await page.getByLabel('Title').fill('Sample reel')
  await page.getByLabel('Change visibility').click()
  await expect(page.getByRole('menuitemradio', { name: 'Private', exact: true })).toBeChecked()
  await page.getByRole('menuitemradio', { name: 'Unlisted' }).click()
  await expect(page.getByRole('button', { name: 'Change visibility, Unlisted' })).toBeFocused()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: 'Sample reel' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Actions for Sample reel' })).toBeFocused()
  await viewer.reload()
  await expect(viewer.locator('video')).toBeVisible()
  await viewer.getByRole('link', { name: 'Video Studio' }).click()
  await expect(viewer.getByRole('heading', { name: /Public channel/ })).toBeVisible()
  await expect(viewer.getByText('Sample reel')).toHaveCount(0)
})

test('cancel an unacknowledged public upload despite a conflict and a lost delete response', async ({
  page,
  request,
}) => {
  const published = Promise.withResolvers<string>()
  const release = Promise.withResolvers<void>()
  await page.context().route('**/complete', async route => {
    const response = await route.fetch()
    published.resolve((await response.json()).id)
    await release.promise
    await route.fulfill({ response })
  })
  await page.goto('/uploads')
  await page.getByLabel('Change visibility').click()
  await page.getByRole('menuitemradio', { name: 'Public' }).click()
  await page.locator('input[type=file]').setInputFiles(await videoFile(page))
  const id = await published.promise
  const path = `/api/videos/${id}/master.m3u8`
  expect((await request.get(path)).ok()).toBe(true)
  let attempts = 0
  await page.route(`**/api/admin/videos/${id}`, async route => {
    attempts++
    if (attempts === 1) {
      return route.fulfill({ status: 409, json: { error: 'Concurrent publication' } })
    }
    if (attempts === 2) {
      await route.fetch()
      return route.abort()
    }
    await route.continue()
  })
  await page.getByRole('button', { name: 'Cancel fixture.mp4' }).click()
  release.resolve()
  await expect(page.getByRole('listitem')).toHaveCount(0, { timeout: 10000 })
  expect(attempts).toBe(3)
  expect((await request.get(path)).status()).toBe(404)
  expect(await (await request.get('/api/videos')).json()).not.toContainEqual(
    expect.objectContaining({ id }),
  )
})

test('retry a failed playlist without leaving the watch page', async ({ page }) => {
  const id = await uploadPublicVideo(page, 'playback.mp4')
  await page.route('**/master.m3u8', route => route.fulfill({ status: 404 }), { times: 1 })
  await page.goto(`/watch/${id}`)
  await expect(page.getByRole('alert')).toContainText('Playback interrupted')
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(() => page.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime))
    .toBeGreaterThan(0)
})

test('the next upload stays in place as the first video becomes playable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1100 })
  await page.goto('/uploads')
  const clip = await videoFile(page, 'a-long-file-name-'.repeat(7) + '.mp4')
  const start = Promise.withResolvers<void>()
  await page.route('**/api/admin/videos', async route => {
    await start.promise
    await route.continue()
  })

  await page
    .locator('input[type=file]')
    .setInputFiles([
      clip,
      { name: 'invalid.mp4', mimeType: 'video/mp4', buffer: Buffer.from('invalid') },
    ])
  const next = page.getByText('invalid.mp4', { exact: true })
  const stopMeasuring = await next.evaluateHandle(element => {
    const offsets = new Set<number>()
    let frame: number

    function measure() {
      offsets.add(element.getBoundingClientRect().top + window.scrollY)
      frame = requestAnimationFrame(measure)
    }

    measure()
    return () => {
      cancelAnimationFrame(frame)
      return [...offsets]
    }
  })

  start.resolve()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible()
  expect(await stopMeasuring.evaluate(stop => stop())).toHaveLength(1)
})
