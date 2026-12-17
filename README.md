# Video Starter

A self-hosted video platform starter with browser-based encoding, adaptive HLS streaming and S3-compatible storage.

Upload a video in desktop Chrome. [Mediabunny](https://mediabunny.dev/) and WebCodecs generate a poster, timeline previews and up to two video qualities in a browser worker. The worker encodes selected qualities in parallel, up to 480p and 1080p without upscaling. Both qualities share one audio track when present and become playable together. Video.js handles adaptive playback and manual quality selection.

## Quick start

Install [Bun](https://bun.sh/), Node.js 22.22+ and Chrome. Run these commands from the repository root.

```sh
bun install
bun run dev
```

Open [Uploads](http://localhost:5173/uploads) and drop two short 720p MP4 files anywhere on the page. Use **+** to add more. Each file stays in its own queue row while the browser checks it locally. All compatible resolutions are selected by default. Choose resolutions and visibility separately for each video. Visibility starts at **Private**. Click the thumbnail to open **Edit video**. Play the local file or drag along the filmstrip, click **Use frame**, then edit the title, description or visibility. **Save changes** updates only that row. **Cancel** discards the edits. For clips with a nonzero start timestamp or files the browser cannot play directly, use the timeline to preview individual frames. Unconfirmed edits stay in this tab and are lost on reload.

Click **Upload 2 videos**. No video data is sent before confirmation. Invalid files stay in the queue for removal. Confirmed rows lock their settings and process one at a time. The rows should keep their positions and heights through publication. Keep the tab open. You can browse the library while it processes. Check both videos for the selected visibility and poster. Hover over the timeline of a newly uploaded video with motion. The preview should change every second as you move along the timeline.

By default, videos and metadata stay in `apps/web/.video-starter/`. Use `bun run dev:local` to ignore bucket settings. Both the local library and the optional `examples/` folder are ignored by Git.

- **Public** videos appear on [the channel](http://localhost:5173/channel).
- **Unlisted** videos are available to anyone with the link.
- **Private** videos are only available in the studio.

The worker draws the poster and one timeline preview per second from the lowest selected resolution. Each JPEG sheet holds up to 25 previews. The worker sizes the last grid before drawing and records each crop in `timeline.vtt`. Previously uploaded videos keep their original preview intervals.

The worker uploads HLS segments as they finish, with up to three transfers in flight. If all slots are busy, encoding waits for a slot. Progress up to 90% follows encoding with concurrent uploads. The remaining transfers advance the bar to 98%. Publication starts at 99% and only a confirmed video reaches 100%. **View video** appears when the server confirms the entire upload.

To verify locally, run `bun run dev:local` and upload a 720p MP4 with sound and both qualities selected. In Chrome DevTools, look for segment PUTs during encoding and one final `complete` request. Play the video, switch between 480p and 720p and seek. Expect audio in both qualities. A silent source should play without an audio track.

**Pause** leaves the upload available for **Resume**. A failed transfer can be retried on the same video. Reload the same tab and choose **Select original** to reconnect a paused upload. The browser keeps the selected resolutions, poster timestamp, visibility, queue metadata, three 128-byte source samples and checksums of encoded outputs in session storage when available. The file name, size and samples help catch accidental substitutions on reload. They do not prove file identity or detect duplicates. It never saves a copy of the source. Closing the tab can lose this queue. Resume within 24 hours of starting the upload, before scheduled cleanup. An interrupted conversion may need to encode both qualities again. Only matching confirmed objects are skipped.

**Cancel** removes the entire upload. Wait for confirmation before closing the tab. Older uploads that already published a lower quality can still resume the remaining quality or use **Keep lower quality**.

Use **Edit details** in the library to choose a JPG, PNG or WebP up to 10 MB. Save to replace the thumbnail on cards and in the player. The browser converts it to JPEG up to 1280 pixels on the longest side and 512 KiB. **Use automatic** restores the original poster. Timeline previews stay unchanged.

If two tabs edit the same video, the second save keeps the draft and reports a conflict. API clients must send the editor's `ETag` as `If-Match` when saving. Missing versions return 428 and stale versions return 412.

## Storage budget

Set `STORAGE_LIMIT_BYTES` in `apps/web/.env.local` or the Worker environment to limit the library's media in bytes. Leave it empty for unlimited storage. Use the same setting for all servers sharing a library. The Uploads page shows published bytes plus outstanding reservations when enabled. The limit covers encoded media and thumbnails, excluding catalog metadata, temporary files and bucket history. Each new reservation checks the catalog and conditionally updates a shared record. This adds storage requests when enabled.

Run `STORAGE_LIMIT_BYTES=100000 bun run dev:local` and upload a 720p MP4 larger than the budget after encoding. Expect a storage error and no further transfers. Cancel to free the reservation or make room and retry. Restart without the variable to remove the test limit.

## Deploy to Cloudflare Workers

Enable R2 in your Cloudflare account. From the repository root, run:

```sh
bun run wrangler login
bun run wrangler r2 bucket create video-starter
bun run build:worker
bun run wrangler deploy
```

Create the private bucket once. To use another name, change both the create command and `bucket_name` in [wrangler.jsonc](wrangler.jsonc). Use a dedicated bucket for each library. The Worker reads and writes media and catalog records through the `STORAGE` binding. Uploads and playback go through the Worker, so no S3 credentials, public bucket or CORS rules are needed.

Open `/channel` to see the public library. Production administration is disabled unless you set `ENABLE_ADMIN=true`. Read [Before hosting](#before-hosting) before enabling uploads. To test the studio locally after building, run `bun run wrangler dev --local --var ENABLE_ADMIN:true` and upload a clip at `http://localhost:8787/uploads`. Wrangler uses local R2 storage.

### Branch previews with Workers Builds

**Protect previews before deploying.** This project sets `previews.vars.ENABLE_ADMIN` to `"true"` so authorized testers can use the studio. Require Cloudflare Access on every branch and deployment URL, including custom domains, or set the variable to `"false"` before creating previews. Anyone who can reach the studio can manage the shared preview library.

1. Set the root directory to the repository root and the build command to `bun run build`. Cloudflare sets `WORKERS_CI=1`, so the build generates the Worker in `apps/web/build/cloudflare`. Locally, use `bun run build:worker` to target the same directory. The default production deploy command is `npx wrangler deploy`.
2. Create the shared preview bucket once with `bun run wrangler r2 bucket create video-starter-preview`. The `previews.r2_buckets` entry in [wrangler.jsonc](wrangler.jsonc) binds it as `STORAGE`. Previews have separate settings. Define any extra preview variables and bindings under `previews` and configure shared secrets in the Previews Base configuration.
3. If **Settings > Builds** shows **Set up Worker Previews**, select **Set up**. Review the preview settings and confirm the Preview command is `npx wrangler preview` before selecting **Switch to Worker Previews**. This [one-time switch](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) is irreversible.
4. Under **Settings > Build > Branch control**, select **Enable Preview Builds**. Confirm the Preview command is `npx wrangler preview`. Push a branch to trigger a build or run `bun run build:worker` and `npx wrangler preview` from the root to deploy manually.

The Worker's Domains tab controls [Preview URLs](https://developers.cloudflare.com/workers/previews/custom-domains/). The repository leaves this setting unchanged on existing Workers. Verify that signed-out requests to `/uploads` and `/api/admin/videos` redirect to Access. After signing in, open `/uploads` to check the studio.

## Optional direct S3 transfers

Use this setup for direct browser transfers with signed URLs. On Workers, set `STORAGE_PROVIDER=s3` or `STORAGE_PROVIDER=r2` to switch without removing credentials. When unset, the Worker uses S3 if any S3 setting is populated and R2 otherwise. An incomplete S3 configuration fails instead of writing to another bucket. Switching providers does not copy data. For an S3-only deployment, remove the `r2_buckets` entry.

For AWS S3, set `S3_BUCKET`, `S3_ENDPOINT` and `S3_REGION` for the bucket and store `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` as Worker secrets. For R2 over the S3 API, follow these steps:

1. Create a private bucket and [an R2 token](https://developers.cloudflare.com/r2/api/tokens/) with **Object Read & Write** access to that bucket.
2. Copy [`apps/web/.env.example`](apps/web/.env.example) to `apps/web/.env.local`. Enter the bucket name, S3 access key ID, secret access key, account endpoint and region `auto`. An optional `S3_PREFIX` isolates a library under one folder. It does not restrict credential permissions.
3. Apply the [CORS rules](apps/web/cloudflare/cors.json) for localhost. The command below replaces existing rules, so use it only on a new bucket.

```sh
bun run wrangler login
bun run wrangler r2 bucket cors set my-bucket --file apps/web/cloudflare/cors.json
```

Restart the dev server. During upload and playback, Chrome's Network panel should show media going directly to R2. The server checks visibility and issues [signed URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) valid for five minutes. Anyone with a signed URL can use it until it expires.

Other S3-compatible stores need path-style requests, SigV4 and conditional writes.

## Customize

- [`apps/web`](apps/web) contains the React Router site, API, storage adapters and end-to-end tests. Register pages and endpoints in [`src/routes.ts`](apps/web/src/routes.ts).
- [`components/ui`](apps/web/src/components/ui) owns reusable controls and their styles. Replace the menu implementation there without changing routes, video features or the player.
- [`packages/video`](packages/video) contains the upload queue, [encoding profiles](packages/video/shared/profiles.ts), player and catalog. Use the player on any page that can reach the video API.

Library and Uploads share one [workspace route](apps/web/src/pages/workspace.tsx). Opening the library directly renders the catalog on the server. Switching to Uploads needs no network request unless a storage budget is enabled. Returning to the library shows the last list while it refreshes. Publishing, editing and deleting also invalidate the list.

```tsx
import { VideoEmbed } from '@app/video/player'

export function LandingPage() {
  return <VideoEmbed id="your-video-id" />
}
```

The [storage contract](packages/video/server/storage.ts) separates the video service from disk and S3. The catalog stores one JSON record per video and scans the library on each listing. For larger libraries, replace it with a paginated index.

## Verify

Run `bun run dev:local` and drop a short 720p MP4 in Chrome. Verify that the queue stays empty while reviewing it. Uncheck 480p and start the upload. Check that only 720p is published. In the library, edit the title and open Visibility. Escape should close the selector and keep the draft. Press Escape again to dismiss the editor. Open Delete video and press `/`. Focus should stay on Cancel. Dismiss the confirmation and press `/` to focus search. On a public video, choose Copy link from its actions menu and check that the Link copied notification appears briefly.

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

**There are no user accounts.** Keep the dev server on localhost. The [Worker](wrangler.jsonc) enables administration for branch previews. Production uses its own settings. Protect the entire deployment, including its `workers.dev` hostname, before setting `ENABLE_ADMIN=true`. Verify that signed-out requests cannot reach the studio or its API.

For direct S3 transfers only, keep credentials in Worker secrets and allow the deployed origin in bucket CORS. The Worker runs [cleanup](packages/video/server/cleanup.ts) hourly. Schedule the same job on other hosts, including when using a bucket with Vite. Abandoned uploads expire after 24 hours and published qualities are retained.

## License

[MIT](LICENSE)
