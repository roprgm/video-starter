import { fileURLToPath } from 'node:url'
import { reactRouter } from '@react-router/dev/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const worker = process.env.BUILD_TARGET === 'cloudflare'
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
        '@ui-sdk/react/alert-dialog',
        '@ui-sdk/react/button',
        '@ui-sdk/react/dialog',
        '@ui-sdk/react/field',
        '@ui-sdk/react/file-input',
        '@ui-sdk/react/input',
        '@ui-sdk/react/menu',
        '@ui-sdk/react/segmented-control',
        '@ui-sdk/react/shortcuts',
        '@ui-sdk/react/textarea',
        '@ui-sdk/react/toast',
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
        ...(worker && {
          '#runtime': fileURLToPath(new URL('./server/runtime.server.ts', import.meta.url)),
        }),
      },
    },
    environments: {
      ssr: {
        build: worker ? { rolldownOptions: { input: 'server/entrypoints/cloudflare.ts' } } : {},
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
