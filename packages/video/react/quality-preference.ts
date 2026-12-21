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

export function QualityPreference() {
  const player = usePlayer()
  const tracks = usePlayer(state => state.videoRenditionList)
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
    // Adaptive switches change the active track without changing the viewer's selection.
    if (previous.current.value !== value) {
      previous.current.value = value
      saveQuality(value)
    }
  }, [player, tracks, value])

  return null
}
