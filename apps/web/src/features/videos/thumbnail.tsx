import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { Video } from '@app/video'
import { posterPath, videoPath } from '@app/video/client'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/feedback'
import styles from './thumbnail.module.css'

export async function thumbnailData(file: File) {
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.85, 0.65, 0.45]) {
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.length < 699000) {
        return url
      }
    }
    throw new Error('Try a smaller thumbnail.')
  } finally {
    image.close()
  }
}

type Props = {
  video: Video
  value?: File | null
  onChange: (file: File | null) => void
}

export function Thumbnail({ video, value, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const original = `${videoPath(video.id, true)}/poster.jpg`
  const current = value === null ? original : posterPath(video, true)

  useEffect(() => {
    if (!value) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(value)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [value])

  function select(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) {
      return
    }
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      setError('Choose a JPG, PNG or WebP up to 10 MB.')
      return
    }
    setError('')
    onChange(file)
  }

  function reset() {
    setError('')
    onChange(null)
  }

  return (
    <div>
      <div className={styles.row}>
        <img src={preview || current} alt="Video thumbnail" />
        <input
          ref={input}
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={select}
        />
        <div>
          <Button variant="plain" onClick={() => input.current?.click()}>
            Choose thumbnail
          </Button>
          <Button variant="plain" disabled={current === original && !value} onClick={reset}>
            Use automatic
          </Button>
        </div>
      </div>
      <Alert>{error}</Alert>
    </div>
  )
}
