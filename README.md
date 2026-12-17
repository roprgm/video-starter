# Video Starter

A self-hosted video platform starter with browser-based encoding, adaptive HLS streaming and S3-compatible storage.

Upload a video in desktop Chrome. [Mediabunny](https://mediabunny.dev/) and WebCodecs generate a poster, timeline previews and up to two video qualities in a browser worker. The 480p version becomes playable first, followed by up to 1080p without upscaling. Video.js handles adaptive playback and manual quality selection.

## Quick start

Install [Bun](https://bun.sh/), Node.js 22.22+ and Chrome. Run these commands from the repository root.

```sh
bun install
bun run dev
```

Open [Uploads](http://localhost:5173/uploads) and drop a short 720p MP4 with audio. Keep the tab open. You can browse the library while it processes. Expect a poster, then 480p and 720p. Hover over the timeline to preview a frame.

By default, videos and metadata stay in `apps/web/.video-starter/`. Use `bun run dev:local` to ignore bucket settings. Both the local library and the optional `examples/` folder are ignored by Git.

- **Public** videos appear on [the channel](http://localhost:5173/channel).
- **Unlisted** videos are available to anyone with the link.
- **Private** videos are only available in the studio.

**Cancel** removes the entire upload, including any published quality. Wait for confirmation before closing the tab. **Keep lower quality** stops processing and leaves the published video available.

If two tabs edit the same video, the second save keeps the draft and reports a conflict. API clients must send the editor's `ETag` as `If-Match` when saving. Missing versions return 428 and stale versions return 412.

## Connect Cloudflare R2

1. Create a private bucket and [an R2 token](https://developers.cloudflare.com/r2/api/tokens/) with **Object Read & Write** access to that bucket.
2. Copy [`apps/web/.env.example`](apps/web/.env.example) to `apps/web/.env.local`. Enter the bucket name, S3 access key ID, secret access key, account endpoint and region `auto`. An optional `S3_PREFIX` isolates a library under one folder. It does not restrict credential permissions.
3. Apply the [CORS rules](apps/web/cloudflare/cors.json) for localhost. The command below replaces existing rules, so use it only on a new bucket.

```sh
bun run wrangler login
bun run wrangler r2 bucket cors set my-bucket --file cloudflare/cors.json
```

Restart the dev server. During upload and playback, Chrome's Network panel should show media going directly to R2. The server checks visibility and issues [signed URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) valid for five minutes. Anyone with a signed URL can use it until it expires.

Other S3-compatible stores need path-style requests, SigV4 and conditional writes.

## Customize

- [`apps/web`](apps/web) contains the React Router site, API, storage adapters and end-to-end tests. Register pages and endpoints in [`src/routes.ts`](apps/web/src/routes.ts).
- [`components/ui`](apps/web/src/components/ui) owns reusable controls and their styles. Replace the menu implementation there without changing routes, video features or the player.
- [`packages/video`](packages/video) contains the upload queue, [encoding profiles](packages/video/shared/profiles.ts), player and catalog. Use the player on any page that can reach the video API.

Library and Uploads share one [workspace route](apps/web/src/pages/workspace.tsx). Opening the library directly renders the catalog on the server. Switching to Uploads needs no network request. Returning to the library shows the last list while it refreshes. Publishing, editing and deleting also invalidate the list.

```tsx
import { VideoEmbed } from '@app/video/player'

export function LandingPage() {
  return <VideoEmbed id="your-video-id" />
}
```

The [storage contract](packages/video/server/storage.ts) separates the video service from disk and S3. The catalog stores one JSON record per video and scans the library on each listing. For larger libraries, replace it with a paginated index.

## Verify

Run `bun run dev:local` and upload a short MP4 in Chrome. In the library, edit the title and open Visibility. Escape should close the selector and keep the draft. Press Escape again to dismiss the editor. Open Delete video and press `/`. Focus should stay on Cancel. Dismiss the confirmation and press `/` to focus search. On a public video, choose Copy link from its actions menu and check that the Link copied notification appears briefly.

Check the grid, list, uploads and public channel at desktop and mobile widths. The player should reach both edges at 600px and below.

Shared colors and sizes live in [tokens.css](apps/web/src/app/tokens.css). Keep reusable control styles beside their components in the `controls` layer and page layout in the `features` layer.

| Command | What it does |
| --- | --- |
| `bun run test` | Checks keyboard menus and offline tab navigation, then uses generated clips to test uploads, playback, privacy, edits and recovery in temporary storage. |
| `bun run build` | Checks TypeScript and builds the browser and server bundles. |
| `bun run preview` | Serves the local build. |
| `bun run build:worker` | Builds the Cloudflare Worker. |
| `bun run wrangler deploy --dry-run` | Checks Worker packaging locally. |

## Before hosting

**There are no user accounts.** Keep the dev server on localhost. The [Worker](apps/web/wrangler.jsonc) disables administration by default. Protect the entire deployment, including its `workers.dev` hostname, before setting `ENABLE_ADMIN=true`. Verify that signed-out requests cannot reach the studio or its API.

Keep S3 credentials in Worker secrets and allow the deployed origin in bucket CORS. The Worker runs [cleanup](packages/video/server/cleanup.ts) hourly. Schedule the same job on other hosts, including when using a bucket with Vite. Abandoned uploads expire after 24 hours and published qualities are retained.

## License

[MIT](LICENSE)
