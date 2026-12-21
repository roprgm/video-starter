import { expect, test } from '@playwright/test'

for (const [path, heading] of [
  ['/', 'Video library'],
  ['/uploads', 'Uploads'],
  ['/channel', 'Public channel'],
]) {
  test(`Worker renders ${path}`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/html')
    expect(await response.text()).toMatch(new RegExp(`<h1\\b[^>]*>\\s*${heading}`))
  })
}
