import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
} from 'mediabunny'

const seconds = 12

function createTone() {
  const sampleRate = 48000
  const tone = new AudioBuffer({ length: seconds * sampleRate, sampleRate })
  const samples = tone.getChannelData(0)

  for (let i = 0; i < samples.length; i++) {
    samples[i] = 0.02 * Math.sin((2 * Math.PI * 440 * i) / sampleRate)
  }

  return tone
}

export async function createClip(fps = 12, start = 0) {
  const canvas = new OffscreenCanvas(1280, 720)
  const context = canvas.getContext('2d')!
  const video = new CanvasSource(canvas, {
    codec: 'avc',
    quality: new Quality({ bitrate: 500_000 }),
  })
  const audio = new AudioBufferSource({
    codec: 'opus',
    quality: new Quality({ bitrate: 64_000 }),
  })
  const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() })
  output.addVideoTrack(video)
  if (!start) {
    output.addAudioTrack(audio)
  }
  await output.start()

  for (let frame = 0; frame < seconds * fps; frame++) {
    context.fillStyle = fps === 25 && frame / fps < 0.24 ? '#ebebff' : '#303659'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#bbabff'
    context.fillRect(Math.round((frame / fps) * 96), 280, 128, 160)
    await video.add(start + frame / fps, 1 / fps)
  }

  if (!start) {
    await audio.add(createTone())
  }
  await output.finalize()
  return new Uint8Array(output.target.buffer!)
}
