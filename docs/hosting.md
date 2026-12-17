# Hosting Video Starter

## Before hosting

**There are no user accounts.** Keep the dev server on localhost. The [Worker](../wrangler.jsonc) enables administration for branch previews. Production uses its own settings. Protect the entire deployment, including its `workers.dev` hostname, before setting `ENABLE_ADMIN=true`. Verify that signed-out requests cannot reach the studio or its API.

For direct S3 transfers only, keep credentials in Worker secrets and allow the deployed origin in bucket CORS. The Worker runs [cleanup](../packages/video/server/cleanup.ts) hourly. Schedule the same job on other hosts, including when using a bucket with Vite. Abandoned uploads expire after 24 hours and published qualities are retained.

## Deploy to Cloudflare Workers

Enable R2 in your Cloudflare account. Run these commands from the repository root.

```sh
bun run wrangler login
bun run wrangler r2 bucket create video-starter
bun run build:worker
bun run wrangler deploy
```

Create the private bucket once. To use another name, change both the create command and `bucket_name` in [wrangler.jsonc](../wrangler.jsonc). Use a dedicated bucket for each library. The Worker reads and writes media and catalog records through the `STORAGE` binding. Uploads and playback go through the Worker, so no S3 credentials, public bucket or CORS rules are needed.

Open `/channel` to see the public library. Production administration is disabled unless you set `ENABLE_ADMIN=true`. Protect the studio and its API before enabling uploads. To test the studio locally after building, run `bun run wrangler dev --local --var ENABLE_ADMIN:true` and upload a clip at `http://localhost:8787/uploads`. Wrangler uses local R2 storage.

### Branch previews with Workers Builds

**Protect previews before deploying.** This project sets `previews.vars.ENABLE_ADMIN` to `"true"` so authorized testers can use the studio. Require Cloudflare Access on every branch and deployment URL, including custom domains, or set the variable to `"false"` before creating previews. Anyone who can reach the studio can manage the shared preview library.

1. Set the root directory to the repository root and the build command to `bun run build`. Cloudflare sets `WORKERS_CI=1`, so the build generates the Worker in `apps/web/build/cloudflare`. Locally, use `bun run build:worker` to target the same directory. The default production deploy command is `npx wrangler deploy`.
2. Create the shared preview bucket once with `bun run wrangler r2 bucket create video-starter-preview`. The `previews.r2_buckets` entry in [wrangler.jsonc](../wrangler.jsonc) binds it as `STORAGE`. Previews have separate settings. Define any extra preview variables and bindings under `previews` and configure shared secrets in the Previews Base configuration.
3. If **Settings > Builds** shows **Set up Worker Previews**, select **Set up**. Review the preview settings and confirm the Preview command is `npx wrangler preview` before selecting **Switch to Worker Previews**. This [one-time switch](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) is irreversible.
4. Under **Settings > Build > Branch control**, select **Enable Preview Builds**. Confirm the Preview command is `npx wrangler preview`. Push a branch to trigger a build or run `bun run build:worker` and `npx wrangler preview` from the root to deploy manually.

The Worker's Domains tab controls [Preview URLs](https://developers.cloudflare.com/workers/previews/custom-domains/). The repository leaves this setting unchanged on existing Workers. Verify that signed-out requests to `/uploads` and `/api/admin/videos` redirect to Access. After signing in, open `/uploads` to check the studio.

## Optional direct S3 transfers

Use this setup for direct browser transfers with signed URLs. On Workers, set `STORAGE_PROVIDER=s3` or `STORAGE_PROVIDER=r2` to switch without removing credentials. When unset, the Worker uses S3 if any S3 setting is populated and R2 otherwise. An incomplete S3 configuration fails instead of writing to another bucket. Switching providers does not copy data. For an S3-only deployment, remove the `r2_buckets` entry.

For AWS S3, set `S3_BUCKET`, `S3_ENDPOINT` and `S3_REGION` for the bucket and store `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` as Worker secrets. For R2 over the S3 API, use the following setup.

1. Create a private bucket and [an R2 token](https://developers.cloudflare.com/r2/api/tokens/) with **Object Read & Write** access to that bucket.
2. Copy [`apps/web/.env.example`](../apps/web/.env.example) to `apps/web/.env.local`. Enter the bucket name, S3 access key ID, secret access key, account endpoint and region `auto`. An optional `S3_PREFIX` isolates a library under one folder. It does not restrict credential permissions.
3. Apply the [CORS rules](../apps/web/cloudflare/cors.json) for localhost. The command below replaces existing rules, so use it only on a new bucket.

```sh
bun run wrangler login
bun run wrangler r2 bucket cors set my-bucket --file apps/web/cloudflare/cors.json
```

Restart the dev server. During upload and playback, Chrome's Network panel should show media going directly to R2. The server checks visibility and issues [signed URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) valid for five minutes. Anyone with a signed URL can use it until it expires.

Other S3-compatible stores need path-style requests, SigV4 and conditional writes.

## Storage budget

Set `STORAGE_LIMIT_BYTES` in `apps/web/.env.local` or the Worker environment to limit the library's media in bytes. Leave it empty for unlimited storage. Use the same setting for all servers sharing a library. The Uploads page shows published bytes plus outstanding reservations when enabled. The limit covers encoded media and thumbnails, excluding catalog metadata, temporary files and bucket history. Each new reservation checks the catalog and conditionally updates a shared record. This adds storage requests when enabled.

Run `STORAGE_LIMIT_BYTES=100000 bun run dev:local` and upload a 720p MP4 larger than the budget after encoding. Expect a storage error and no further transfers. Cancel to free the reservation or make room and retry. Restart without the variable to remove the test limit.
