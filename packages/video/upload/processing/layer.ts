import {
  BufferTarget,
  CmafOutputFormat,
  Conversion,
  HlsOutputFormat,
  NullTarget,
  Output,
  PathedTarget,
  Quality,
  type Input,
  type ConversionVideoOptions,
} from 'mediabunny'
import { audioBitrate, segmentDuration, type Rendition } from '#video/shared/profiles.ts'

type Layer = {
  input: Input
  layer: number
  size: Rendition
  save: (name: string, body: ArrayBuffer | Blob) => Promise<void>
  progress: (percent: number) => void
  process?: ConversionVideoOptions['process']
  master: string
}

export async function encodeLayer({
  input,
  layer,
  size,
  save,
  process,
  progress,
  master,
}: Layer) {
  let segments = 0
  const root = `master-${layer}.m3u8`
  const output = new Output({
    format: new HlsOutputFormat({
      segmentFormat: new CmafOutputFormat(),
      targetDuration: segmentDuration,
      getPlaylistPath: () => `playlist-${layer}.m3u8`,
      getInitPath: () => `init-${layer}.m4s`,
      getSegmentPath: ({ n }) => `segment-${layer}-${n}.m4s`,
      onSegment: (_, { n }) => {
        segments = n
      },
      onMaster: content => {
        // Each pass emits one muxed variant. Keep the earlier variants in the new master.
        const variant = content.indexOf('#EXT-X-STREAM-INF:')
        if (variant < 0) {
          throw new Error('Missing HLS variant.')
        }
        master = master ? master.trimEnd() + '\n' + content.slice(variant) : content
      },
    }),
    target: new PathedTarget(root, ({ path, isRoot }) => {
      if (isRoot) {
        return new NullTarget()
      }
      return new BufferTarget({ onFinalize: buffer => save(path, buffer) })
    }),
  })
  const conversion = await Conversion.init({
    input,
    output,
    tracks: 'primary',
    tags: {},
    video: {
      codec: 'avc',
      forceTranscode: true,
      quality: new Quality({ bitrate: size.bitrate }),
      width: size.width,
      height: size.height,
      fit: 'fill',
      keyFrameInterval: segmentDuration,
      allowTransformationMetadata: false,
      process,
    },
    audio: {
      codec: 'aac',
      forceTranscode: true,
      quality: new Quality({ bitrate: audioBitrate }),
      numberOfChannels: 2,
      sampleRate: 48000,
    },
  })
  if (!conversion.isValid || conversion.discardedTracks.length) {
    const reason = conversion.discardedTracks.map(t => t.reason.replaceAll('_', ' ')).join(', ')
    throw new Error(`Chrome could not encode this file. ${reason}`)
  }
  let previous = -1
  conversion.onProgress = fraction => {
    const percent = Math.floor(fraction * 100)
    if (percent !== previous) {
      previous = percent
      progress(percent)
    }
  }
  await conversion.execute()
  if (!segments || !master) {
    throw new Error('The encoder produced an empty stream.')
  }
  await save(root, new Blob([master]))
  return { segments, master }
}
