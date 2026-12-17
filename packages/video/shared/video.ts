export const visibilities = ['public', 'unlisted', 'private'] as const
export type Visibility = (typeof visibilities)[number]

export type Details = {
  title: string
  description: string
  visibility: Visibility
}

export type Video = Details & {
  id: string
  created: number
  bytes: number
  duration: number
  heights: number[]
  pending?: number
  preview?: string
}
