# Video Starter

A self-hosted video platform with a publishing studio, a public channel and an adaptive HLS player.

**Your browser does the encoding.** Chrome can encode 480p and 1080p streams in parallel, uploading segments as they’re ready. Smaller videos are never upscaled. The original stays on your device.

## Try it locally

Install [Bun](https://bun.sh/), Node.js 22.22+ and desktop Chrome. Run these commands from the repository root.

```sh
bun install
bun run dev:local
```

Open [Uploads](http://localhost:5173/uploads) in Chrome. Drop in a short MP4. Click its thumbnail to [trim, crop, rotate or choose a cover](docs/development.md#edit-a-clip). Click **Upload 1 video**. Keep the tab open until **View video** appears.

Play the video and hover over the timeline to preview each second. Videos start private. Choose **Public** to share one on [your channel](http://localhost:5173/channel).

## Make it yours

- [Customize the player and encoding](docs/development.md#customize)
- [Run the tests and verify playback](docs/development.md#verification)
- [Deploy to Cloudflare Workers with R2 or S3](docs/hosting.md)

[Protect the studio](docs/hosting.md#before-hosting) before deploying. It has no built-in sign-in.

[MIT License](LICENSE)
