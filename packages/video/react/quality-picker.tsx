import { usePlayer } from '@videojs/react/video'
import { useLayoutEffect, useRef } from 'react'

const storageKey = 'video-starter:quality'

function readQuality() {
  try {
    return localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

function saveQuality(value: string) {
  try {
    localStorage.setItem(storageKey, value)
  } catch {
    // Embedded players can be denied access to storage.
  }
}

function resolution(track?: { width?: number; height?: number }) {
  if (track?.width && track.height) {
    return `${Math.min(track.width, track.height)}p`
  }
}

export function QualityPicker() {
  const player = usePlayer()
  const tracks = usePlayer(state => state.videoRenditionList)
  const active = usePlayer(state => state.activeVideoRendition)
  const visible = usePlayer(state => !state.started || state.controlsVisible)
  const previous = useRef({ count: 0, value: 'auto' })
  const selected = tracks.find(track => track.selected)
  const value = resolution(selected) ?? 'auto'

  // A new manifest can add a previously unavailable resolution during playback.
  useLayoutEffect(() => {
    if (previous.current.count !== tracks.length) {
      const saved = readQuality()
      const match = tracks.find(track => resolution(track) === saved)
      previous.current = { count: tracks.length, value: resolution(match) ?? 'auto' }
      if (match && !match.selected) {
        player.selectVideoRendition(match.id)
      }
      return
    }
    // Both controls update the selection. Adaptive switches only change the active track.
    if (previous.current.value !== value) {
      previous.current.value = value
      saveQuality(value)
    }
  }, [player, tracks, value])

  if (!tracks.length) {
    return null
  }

  const onlyTrack = tracks.length === 1 ? tracks[0] : undefined
  const current = resolution(active ?? onlyTrack)
  const auto = current ? `Auto (${current})` : 'Auto'

  return (
    <label className="video-quality" data-visible={visible}>
      <span>Quality</span>
      <select
        aria-label="Quality"
        value={selected?.id ?? 'auto'}
        onChange={event => player.selectVideoRendition(event.currentTarget.value)}
      >
        <option value="auto">{auto}</option>
        {tracks.map(track => (
          <option key={track.id} value={track.id}>
            {resolution(track)}
          </option>
        ))}
      </select>
    </label>
  )
}
