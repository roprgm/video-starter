import type { HlsJsAdapter } from '@videojs/hlsjs-video'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { VideoPlayer, VideoSkin } from '@videojs/react/video'
import '@videojs/react/video/skin.css'
import { useLayoutEffect, useRef, useState } from 'react'
import { QualityPreference } from './quality-preference'

type Position = {
  time: number
  playing: boolean
  rate: number
  muted: boolean
  volume: number
  loaded: boolean
}

type PlaybackState = 'initial' | 'recovering' | 'failed'

// hls.js can extend the time target to fill its byte budget unless an upper bound is set.
const engine = { hlsJs: { maxBufferLength: 18, maxMaxBufferLength: 24, backBufferLength: 12 } }

function restore(media: HlsJsAdapter, position: Position) {
  media.muted = position.muted
  media.volume = position.volume
  media.playbackRate = position.rate

  if (position.time > 0) {
    media.addEventListener(
      'loadedmetadata',
      () => {
        media.currentTime = position.time
      },
      { once: true },
    )
  }

  if (position.playing) {
    void media.play().catch(() => {
      // Autoplay rules can require another click after a source change.
    })
  } else if (position.loaded || position.time > 0) {
    media.preload = 'metadata'
  }
}

export default function Playback({
  base,
  qualities,
  poster,
}: {
  base: string
  qualities: number
  poster: string
}) {
  const adapter = useRef<HlsJsAdapter>(null)
  const resume = useRef<Position | null>(null)
  const [state, setState] = useState<PlaybackState>('initial')

  useLayoutEffect(() => {
    const media = adapter.current
    if (!media) {
      return
    }

    function handleError() {
      if (state === 'initial' && media?.error?.code === MediaError.MEDIA_ERR_DECODE) {
        setState('recovering')
        return
      }
      setState('failed')
    }

    media.addEventListener('error', handleError)

    // Reload the updated master in the same player so the skin keeps the poster hidden.
    if (media.source) {
      void media.load()
    } else {
      media.source = { src: `${base}/master.m3u8`, engine }
    }

    if (resume.current) {
      restore(media, resume.current)
    }

    return () => {
      media.removeEventListener('error', handleError)
      resume.current = {
        time: media.currentTime,
        playing: !media.paused,
        rate: media.playbackRate,
        muted: media.muted,
        volume: media.volume,
        loaded: media.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA,
      }
    }
  }, [base, qualities, state])

  if (state === 'failed') {
    return (
      <div className="video-playback-error" role="alert">
        <p>Playback interrupted.</p>
        <button type="button" onClick={() => setState('initial')}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <VideoPlayer key={state} poster={poster}>
      <VideoSkin>
        <HlsJsVideo mediaRef={adapter} preload="none" playsInline>
          <track default kind="metadata" label="thumbnails" src={`${base}/timeline.vtt`} />
        </HlsJsVideo>
      </VideoSkin>
      <QualityPreference />
    </VideoPlayer>
  )
}
