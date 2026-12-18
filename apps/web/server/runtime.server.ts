import { createContext, type LoaderFunctionArgs } from 'react-router'
import type { Videos } from '@app/video/server'

export type Runtime = { videos: Videos; admin: boolean; origin?: string }

export const runtimeContext = createContext<Runtime>()

export function runtime({ context }: LoaderFunctionArgs) {
  return context.get(runtimeContext)
}
