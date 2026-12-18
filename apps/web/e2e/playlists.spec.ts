import { expect, test } from '@playwright/test'
import { videoFile } from './upload'

test('organize mixed-visibility videos without changing their audience', async ({
  page,
  request,
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const titles = ['Series Alpha', 'Series Bravo', 'Series Charlie']
  await page.goto('/uploads')
  const clip = await videoFile(page, 'series.mp4', 6)
  await page.locator('input[type=file]').setInputFiles(
    titles.map(title => ({ ...clip, name: `${title}.mp4` })),
  )
  const visibility = page.getByRole('combobox', { name: 'Visibility' })
  await visibility.nth(1).click()
  await page.getByRole('option', { name: 'Unlisted' }).click()
  await visibility.nth(2).click()
  await page.getByRole('option', { name: 'Public', exact: true }).click()
  await button('Upload 3 videos').click()
  const links = page.getByRole('link', { name: 'View video' })
  await expect(links).toHaveCount(3, { timeout: 35000 })
  const paths = await links.evaluateAll(items => items.map(item => item.getAttribute('href')))

  await page.getByRole('link', { name: 'Library', exact: true }).click()
  const search = page.getByLabel('Search videos')
  await search.fill('series ')
  await button('Sort videos, Newest first').click()
  await page.getByRole('menuitemradio', { name: 'Title A to Z' }).click()
  await button('Select all 3 visible videos').click()
  await button('Add to playlist').click()
  await page.getByLabel('Playlist name').fill('Highlights')
  await button('Create playlist').click()
  await expect(button('Playlist, Highlights')).toBeFocused()

  await page.setViewportSize({ width: 375, height: 800 })
  const layout = page.getByRole('radio', { name: 'List view' })
  const size = (await layout.boundingBox())!
  expect(size.width).toBe(size.height)
  const cardsTop = () =>
    page.getByRole('article').first().evaluate(card => card.getBoundingClientRect().top)
  const top = await cardsTop()
  await search.fill('bravo')
  await expect(layout).toBeHidden()
  expect(await cardsTop()).toBe(top)
  await button('Close search').click()
  await expect(layout).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(1)
  await button('Reorder playlist').click()
  const dialog = page.getByRole('dialog', { name: 'Reorder playlist' })
  const heading = (await dialog.getByRole('heading').boundingBox())!
  const list = (await dialog.getByRole('list').boundingBox())!
  expect(list.x).toBe(heading.x)
  const rows = dialog.getByRole('listitem')
  const heights = await rows.evaluateAll(items => items.map(row => row.clientHeight))
  expect(new Set(heights).size).toBe(1)
  await button('Move Series Alpha down').press('Enter')
  await expect(button('Move Series Alpha down')).toBeFocused()
  await button('Save order').click()
  await expect(button('Reorder playlist')).toBeFocused()
  await page.reload()
  const cards = page.getByRole('article').getByRole('link', { name: /^Series/ })
  await expect(cards).toHaveText(['Series Bravo', 'Series Alpha', 'Series Charlie'])

  await button('Filter by visibility, All videos').click()
  await page.getByRole('menuitemradio', { name: 'Private' }).click()
  await expect(cards).toHaveText(['Series Alpha'])
  await button('Select the visible video').click()
  await button('Filter by visibility, Private').click()
  await page.getByRole('menuitemradio', { name: 'All videos' }).click()
  await expect(button('Add to playlist')).toHaveCount(0)

  await page.getByLabel('Select Series Bravo').check()
  await page.getByLabel('Select Series Alpha').check()
  await button('Remove from Highlights').click()
  await page.route('**/api/admin/playlists', route => route.fulfill({ status: 503 }), { times: 1 })
  await button('Remove').click()
  await expect(page.getByRole('alert')).toContainText('503')
  await button('Remove').click()
  await expect(cards).toHaveText(['Series Charlie'])

  await button('Playlist, Highlights').click()
  await page.getByRole('menuitemradio', { name: 'All videos' }).click()
  await search.fill('Series')
  await button('Select all 3 visible videos').click()
  await button('Add to playlist').click()
  const add = page.getByRole('dialog', { name: 'Add to playlist' })
  await expect(add).toContainText('1 already in playlist')
  await button('Add videos').click()
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toHaveText('Series Charlie')

  expect((await request.get(`/api${paths[0]}`)).status()).toBe(403)
  expect((await request.get(`/api${paths[1]}`)).status()).toBe(200)
  const channel = await request.get('/channel')
  const html = await channel.text()
  expect(html).toContain('Series Charlie')
  expect(html).not.toMatch(/Series Alpha|Series Bravo|Highlights/)
  expect((await request.patch('/api/admin/playlists', { data: {} })).status()).toBe(403)
})
