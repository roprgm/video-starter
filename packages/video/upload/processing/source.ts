import { BlobSource, Input, MATROSKA, MP4, QTFF, WEBM } from 'mediabunny'
import { renditions } from '#video/shared/profiles.ts'

export function openSource(file: File) {
  return new Input({
    source: new BlobSource(file),
    formats: [MP4, QTFF, WEBM, MATROSKA],
  })
}

export async function inspect(input: Input) {
  const video = await input.getPrimaryVideoTrack()
  if (!video || !(await video.canDecode())) {
    throw new Error('No supported video track. Try an H.264 MP4.')
  }
  const audio = await input.getPrimaryAudioTrack()
  if (audio && !(await audio.canDecode())) {
    throw new Error('Unsupported audio track. Try an MP4 with AAC audio.')
  }
  const tracks = audio ? [video, audio] : [video]
  const width = await video.getDisplayWidth()
  const height = await video.getDisplayHeight()
  const start = Math.max(0, await input.getFirstTimestamp(tracks))
  const end = await input.getDurationFromMetadata(tracks)
  if (end != null && (!Number.isFinite(end) || end <= start)) {
    throw new Error('Invalid video duration.')
  }
  return { video, audio, tracks, start, end, width, height, sizes: renditions(width, height) }
}
