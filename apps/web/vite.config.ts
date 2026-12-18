import { fileURLToPath } from 'node:url'
import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'
import { target } from './build-target.ts'

const runtime = {
  local: './server/entrypoints/local.ts',
  node: './server/entrypoints/node.ts',
  cloudflare: './server/runtime.server.ts',
}

export default defineConfig(({ mode }) => {
  const test = mode === 'test'
  return {
    plugins: [reactRouter()],
    server: {
      strictPort: true,
      fs: {
        deny: [
          '.env',
          '.env.*',
          '*.{crt,pem}',
          '**/.git/**',
          '**/.video-starter/**',
          '**/.wrangler/**',
          '**/.aws/**',
          '.dev.vars*',
        ],
      },
    },
    // Discover worker and lazy player dependencies before a reload can interrupt an upload.
    optimizeDeps: {
      include: [
        '@base-ui/react/alert-dialog',
        '@base-ui/react/form',
        '@base-ui/react/radio',
        '@base-ui/react/radio-group',
        '@base-ui/react/select',
        '@base-ui/react/toast',
        '@base-ui/react/button',
        '@base-ui/react/dialog',
        '@base-ui/react/field',
        '@base-ui/react/menu',
        '@dnd-kit/react',
        '@dnd-kit/react/sortable',
        'lucide-react',
        'mediabunny',
        '@app/video > @mediabunny/aac-encoder',
        '@app/video > @videojs/react/video',
        '@app/video > @videojs/react/media/hlsjs-video',
      ],
    },
    cacheDir: test ? 'node_modules/.vite-test' : 'node_modules/.vite',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        'hls.js': 'hls.js/light',
        '#runtime': fileURLToPath(new URL(runtime[target], import.meta.url)),
      },
    },
    environments: {
      ssr: {
        build: target === 'cloudflare'
          ? { rolldownOptions: { input: 'server/entrypoints/cloudflare.ts' } }
          : {},
      },
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  { name: 'site', test: /\/apps\/web\/src\/.*\.css$/ },
                  { name: 'hls', test: /node_modules\/hls\.js\// },
                ],
              },
            },
          },
        },
      },
    },
    worker: { format: 'es' },
  }
})
