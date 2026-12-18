# Developing Video Starter

Follow the [local setup](../README.md#try-it-locally) first. Run commands from the repository root.

## Uploads

Drop two short 720p MP4s on the Uploads page. Use **+** to add more files. Choose resolutions and visibility in each video’s queue row.

### Edit a clip

Click a thumbnail to open **Edit video**. Try a 12-second landscape MP4 with sound.

1. Drag the chevrons at the edges of the filmstrip to keep seconds 3 through 9. Use the arrow keys for 0.01-second adjustments or Shift with an arrow for a full second. Playback stays inside the selection.
2. Rotate clockwise, choose **4:5** and drag the video inside the frame to adjust the crop. You can also focus the frame and use the arrow keys. A 1280 × 720 source now shows a 720 × 900 frame. **Reset** clears the trim, rotation and crop.
3. Scrub to second 4 and click **Use frame**. The labels use source time. If you trim away the thumbnail, the first frame of the selection replaces it.
4. Save, reopen and check the framing. After uploading, expect six seconds of video with the original sound, the selected poster and six timeline previews. The queue recalculates available resolutions after cropping.

Edits run locally during HLS conversion. The [editor package](../packages/video/editor) shares the timing and framing calculations between the studio and encoder. Only the resulting stream and images are uploaded.

If the browser can’t play the file, you can still preview individual frames on the timeline. Edit the title and description if needed. **Save changes** updates the row. **Cancel** discards your edits. Reloading discards unsubmitted drafts.

### Publish the batch

Click **Upload 2 videos**. No video data is sent before confirmation. Invalid files stay in the queue for removal. Confirmed rows lock their settings and process one at a time. The rows should keep their positions and heights through publication. Keep the tab open. You can browse the library while it processes. Check both videos for the selected visibility and poster. Hover over the timeline of a newly uploaded video with motion. The preview should change every second as you move along the timeline.

`bun run dev:local` ignores bucket settings and stores videos and metadata in `apps/web/.video-starter/`. Use `bun run dev` to load configured storage settings. Both the local library and the optional `examples/` folder are ignored by Git.

- **Public** videos appear on [the channel](http://localhost:5173/channel).
- **Unlisted** videos are available to anyone with the link.
- **Private** videos are only available in the studio.

## Playlists

Select videos in the library and choose **Add to playlist**. New videos are appended in the order shown. Adding a video twice keeps its original position. Use **All videos** to switch playlists. Searching by title or changing visibility filters clears the selection. **Select all** applies to the visible results.

**Reorder** always opens the entire playlist in manual order. Drag a handle or use the arrow buttons, then **Save order**. Reload to verify. Other sorts only change the view. Removing videos from a playlist or deleting the playlist keeps the videos and their links intact.

The studio stores names and ordered IDs in `library/playlists.json`. Deleted videos disappear from every list immediately. The next playlist write drops their IDs. The public channel reads only public catalog entries, regardless of playlist membership.

Run `bun run test playlists.spec.ts` for a local check with three generated clips, one at each visibility level.

## Encoding and playback

[Mediabunny](https://mediabunny.dev/) and WebCodecs encode up to two qualities in parallel, capped at 480p and 1080p without upscaling. Both share one audio track when present. Video.js handles adaptive playback and manual quality selection.

The worker draws the poster and one timeline preview per second from the lowest selected resolution. Each JPEG sheet holds up to 25 previews. The worker sizes the last grid before drawing and records each crop in `timeline.vtt`. Previously uploaded videos keep their original preview intervals.

The worker uploads HLS segments as they finish, with up to three transfers in flight. If all slots are busy, encoding waits for a slot. Progress up to 90% follows encoding with concurrent uploads. The remaining transfers advance the bar to 98%. Publication starts at 99% and only a confirmed video reaches 100%. **View video** appears when the server confirms the entire upload.

To verify locally, run `bun run dev:local` and upload a 720p MP4 with sound and both qualities selected. In Chrome DevTools, look for segment PUTs during encoding and one final `complete` request. Play the video, switch between 480p and 720p and seek. Expect audio in both qualities. A silent source should play without an audio track.

## Recovery

**Pause** leaves the upload available for **Resume**. A failed transfer can be retried on the same video. Reload the same tab and choose **Select original** to reconnect a paused upload. The browser keeps the selected resolutions, poster timestamp, visibility, queue metadata, three 128-byte source samples and checksums of encoded outputs in session storage when available. The file name, size and samples help catch accidental substitutions on reload. They do not prove file identity or detect duplicates. It never saves a copy of the source. Closing the tab can lose this queue. Resume within 24 hours of starting the upload, before scheduled cleanup. An interrupted conversion may need to encode both qualities again. Only matching confirmed objects are skipped.

**Cancel** removes the entire upload. Wait for confirmation before closing the tab. Older uploads that already published a lower quality can still resume the remaining quality or use **Keep lower quality**.

## Editing published videos

Use **Edit details** in the library to choose a JPG, PNG or WebP up to 10 MB. Save to replace the thumbnail on cards and in the player. The browser converts it to JPEG up to 1280 pixels on the longest side and 512 KiB. **Use automatic** restores the original poster. Timeline previews stay unchanged.

If two tabs edit the same video, the second save keeps the draft and reports a conflict. API clients must send the editor's `ETag` as `If-Match` when saving. Missing versions return 428 and stale versions return 412.

## Customize

- [`apps/web`](../apps/web) contains the React Router site, API, storage adapters and end-to-end tests. Register pages and endpoints in [`src/routes.ts`](../apps/web/src/routes.ts).
- [`components/ui`](../apps/web/src/components/ui) owns reusable controls and their styles. Replace the menu implementation there without changing routes, video features or the player.
- [`packages/video`](../packages/video) contains the upload queue, [encoding profiles](../packages/video/shared/profiles.ts), player and catalog. Use the player on any page that can reach the video API.

Library and Uploads share one [workspace route](../apps/web/src/pages/workspace.tsx). Opening the library directly renders the catalog on the server. Switching to Uploads needs no network request unless a storage budget is enabled. Returning to the library shows the last list while it refreshes. Publishing, editing and deleting also invalidate the list.

```tsx
import { VideoEmbed } from '@app/video/player'

export function LandingPage() {
  return <VideoEmbed id="your-video-id" />
}
```

The [storage contract](../packages/video/server/storage.ts) separates the video service from disk and S3. The catalog stores one JSON record per video and scans the library on each listing. For larger libraries, replace it with a paginated index.

## Verification

Run `bun run dev:local` and drop a short 720p MP4 in Chrome. Verify that the video appears in the queue and no upload starts before confirmation. Uncheck 480p and start the upload. Check that only 720p is published. In the library, edit the title and open Visibility. Escape should close the selector and keep the draft. Press Escape again to dismiss the editor. Open Delete video and press `/`. Focus should stay on Cancel. Dismiss the confirmation and press `/` to focus search. On a public video, choose Copy link from its actions menu and check that the Link copied notification appears briefly.

Check the grid, list, uploads and public channel at desktop and mobile widths. The player should reach both edges at 600px and below.

Shared colors and sizes live in [tokens.css](../apps/web/src/app/tokens.css). Keep reusable control styles beside their components in the `controls` layer and page layout in the `features` layer.

| Command | What it does |
| --- | --- |
| `bun run test` | Checks keyboard menus and offline tab navigation, then uses generated clips to test uploads, playback, privacy, edits and recovery in temporary storage. |
| `bun run build` | Checks TypeScript and builds the browser and server bundles. |
| `bun run preview` | Serves the local build. |
| `bun run build:worker` | Builds the Cloudflare Worker. |
| `bun run wrangler deploy --dry-run` | Checks Worker packaging locally. |
