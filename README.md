# Video Starter

A starting point for building a self-hosted video platform.

Videos are encoded locally in the browser using [Mediabunny](https://mediabunny.dev/) and WebCodecs. HLS segments are uploaded directly to S3-compatible storage during encoding and streamed from the same bucket.

## Features

- **In-browser encoding** at multiple resolutions (e.g. 480p, 720p, 1080p).
- **Adaptive HLS playback** with automatic quality switching based on available bandwidth.
- **Automatic thumbnail generation** and timeline previews.
- **Pre-upload adjustments** including trimming, cropping, rotation and thumbnail selection.
- **Resumable uploads** with support for batch processing.
- **Video library** with playlists and visibility controls.
- **Embeddable React player** with manual quality selection.

## Getting started

Requires [Bun](https://bun.sh/), Node.js 22.22+ and desktop Chrome.

```sh
bun install
bun run dev:local
```

The [Uploads page](http://localhost:5173/uploads) uses local disk storage in this mode. A short 720p MP4 produces 480p and 720p playback options.

Play the uploaded video and choose **Settings → Quality → 480p**. Reload and start playback again to verify the selection persists. **Auto** adapts to the connection and shows the current resolution. If a video lacks your preferred resolution, it plays on Auto without replacing your saved choice. The menu requires a browser that supports manual HLS quality selection, such as desktop Chrome.

The [Video.js patch](patches/videojs-single-quality.patch) keeps **Quality** available for a single resolution. When upgrading Video.js, verify that a 480p-only upload still offers both **Auto** and **480p**.

For S3, `bun run dev` reads [bucket settings](apps/web/.env.example) from `apps/web/.env.local`. Bucket CORS must allow `GET`, `HEAD` and `PUT` from the app origin.

## Hosting

| Runtime | Build | Storage |
| --- | --- | --- |
| Node.js | `bun run build:node` then `bun run start` | S3 settings from the process environment |
| Cloudflare Workers | `bun run build:worker` | Native R2 binding or S3 |

Administration is disabled by default on Node.js and enabled on [Worker previews](wrangler.jsonc). With `ENABLE_ADMIN=true`, the studio and admin API require external authentication. Behind a TLS proxy, Node.js requires the public origin for writes (e.g. `APP_ORIGIN=https://studio.example.com`).

`bun run build:worker` starts the compiled Worker locally with isolated R2 storage and checks that `/`, `/uploads` and `/channel` return HTTP 200 with the expected HTML. No browser or Cloudflare credentials are needed. Set the Cloudflare Workers Builds command to `bun run build` to run these checks before deployment. Run `WORKERS_CI=1 bun run build` to reproduce the CI build locally.

[MIT License](LICENSE)
