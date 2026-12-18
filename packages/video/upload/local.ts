import { sourceSample } from './checkpoint'

export async function analyzeVideo(file: File, signal: AbortSignal) {
  if (!file.size) {
    throw new Error('This file is empty.')
  }
  if (!window.isSecureContext || !('VideoEncoder' in window)) {
    throw new Error('Video encoding needs desktop Chrome on HTTPS or localhost.')
  }
  const { analyze } = await import('./processing/analyze')
  const info = await analyze(file, signal)
  return { ...info, sourceSample: await sourceSample(file) }
}

export type Analysis = Awaited<ReturnType<typeof analyzeVideo>>
