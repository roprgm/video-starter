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

type Options = {
  trim?: { start: number; end: number }
  rotate?: ConversionVideoOptions['rotate']
  crop?: ConversionVideoOptions['crop']
  input: Input
  sizes: Rendition[]
  save: (name: string, body: ArrayBuffer | Blob) => Promise<void>
  progress: (percent: number) => void
  process?: ConversionVideoOptions['process']
  previousMaster?: string
}

export async function encodeHls(options: Options) {
  const { input, sizes, save, process, progress, previousMaster } = options
  // Only uploads started before parallel encoding can have a published first quality.
  const offset = previousMaster ? 1 : 0
  const segments: number[] = []
  const root = `master-${offset + sizes.length}.m3u8`
  let master = ''
  const output = new Output({
    format: new HlsOutputFormat({
      segmentFormat: new CmafOutputFormat(),
      targetDuration: segmentDuration,
      getPlaylistPath: ({ n }) => {
        segments[n - 1] = 0
        return `playlist-${offset + n}.m3u8`
      },
      getInitPath: ({ n }) => `init-${offset + n}.m4s`,
      getSegmentPath: ({ playlist, n }) => `segment-${offset + playlist.n}-${n}.m4s`,
      onSegment: (_, { playlist, n }) => {
        segments[playlist.n - 1] = n
      },
      onMaster: content => {
        const variant = content.indexOf('#EXT-X-STREAM-INF:')
        if (variant < 0) {
          throw new Error('Missing HLS variant.')
        }
        master = content
        if (previousMaster) {
          master = previousMaster.trimEnd() + '\n' + content.slice(variant)
        }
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
    trim: options.trim,
    tracks: 'primary',
    tags: {},
    video: sizes.map((size, index): ConversionVideoOptions => ({
      rotate: options.rotate,
      crop: options.crop,
      codec: 'avc',
      forceTranscode: true,
      quality: new Quality({ bitrate: size.bitrate }),
      width: size.width,
      height: size.height,
      fit: 'fill',
      keyFrameInterval: segmentDuration,
      allowTransformationMetadata: false,
      process: index === 0 ? process : undefined,
    })),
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
  if (!master || !segments.length || segments.includes(0)) {
    throw new Error('The encoder produced an empty stream.')
  }
  await save(root, new Blob([master]))
  return segments
}
