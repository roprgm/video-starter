export type Layout = 'grid' | 'list'

// The server needs the preference before it renders the first row.
const listCookie = 'video-layout=list'

export function libraryLayout(request: Request): Layout {
  const cookies = request.headers.get('Cookie')?.split(/;\s*/)
  return cookies?.includes(listCookie) ? 'list' : 'grid'
}

export function saveLibraryLayout(layout: Layout) {
  const maxAge = layout === 'list' ? 31536000 : 0
  document.cookie = `${listCookie}; Path=/; Max-Age=${maxAge}; SameSite=Lax`
}
