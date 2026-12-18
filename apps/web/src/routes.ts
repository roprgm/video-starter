import { layout, route, type RouteConfig } from '@react-router/dev/routes'
import { adminPlaylists, adminVideos, publicVideos } from '@app/video/api'
import { paths } from './paths'

export default [
  layout('app/studio.tsx', [
    // Both studio tabs share one route module and its styles.
    route(`${paths.uploads}?`, 'pages/workspace.tsx'),
    route(paths.video, 'pages/video.tsx'),
  ]),
  layout('app/public.tsx', [
    route(paths.channel, 'pages/channel.tsx'),
    route(paths.watch, 'pages/watch.tsx'),
  ]),
  layout('api/headers.ts', [
    route(publicVideos, 'api/videos/list.ts'),
    route(`${publicVideos}/:id`, 'api/videos/details.ts'),
    route(`${publicVideos}/:id/:name`, 'api/videos/media.ts'),
    layout('api/admin.ts', [
      route('/api/admin/storage', 'api/videos/storage.ts'),
      route(adminPlaylists, 'api/videos/playlists.ts'),
      route(adminVideos, 'api/videos/manage.ts'),
      route(`${adminVideos}/:id`, 'api/videos/edit.ts'),
      route(`${adminVideos}/:id/pending`, 'api/videos/pending.ts'),
      route(`${adminVideos}/:id/sign`, 'api/videos/sign.ts'),
      route(`${adminVideos}/:id/complete`, 'api/videos/complete.ts'),
      route(`${adminVideos}/:id/:name`, 'api/videos/object.ts'),
    ]),
  ]),
] satisfies RouteConfig
