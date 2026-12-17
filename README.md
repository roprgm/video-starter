# Video Starter

A self-hosted video platform with a publishing studio, a public channel and an adaptive HLS player.

**Your browser does the encoding.** Drop in a 1080p video and Chrome creates 480p and 1080p streams in parallel, uploading segments as they’re ready. The original stays on your device.

## Try it locally

With [Bun](https://bun.sh/) and Node.js 22.22+ installed, run from the repository root.

```sh
bun install
bun run dev:local
```

Open [Uploads](http://localhost:5173/uploads) in desktop Chrome. Drop in a short MP4, choose a thumbnail and click **Upload**. Keep the tab open until **View video** appears.

Play the video and hover over the timeline to preview each second. Videos start private. Choose **Public** to share one on [your channel](http://localhost:5173/channel).

## Make it yours

- [Customize the player and encoding](docs/development.md#customize)
- [Deploy to Cloudflare Workers with R2 or S3](docs/hosting.md)

Protect the studio before deploying. It has no built-in sign-in.

[MIT License](LICENSE)
