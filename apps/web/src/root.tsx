import type { ReactNode } from 'react'
import {
  Links,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
  useRevalidator,
  Link,
} from 'react-router'
import { getPublicationRevision } from '@app/video/upload'
import { icon } from '@/app/icon'
import '@/app/styles.css'
import { Button, buttonClass } from '@/components/ui/button'
import { Notifications } from '@/components/ui/feedback'

export function loader() {
  return { revision: 0 }
}

export function clientLoader() {
  return { revision: getPublicationRevision() }
}

// Capture the queue revision alongside each page load, before any streamed video resolves.
export function shouldRevalidate() {
  return true
}

export function headers() {
  return { 'Cache-Control': 'private, no-store' }
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#101012" />
        <link rel="icon" href={icon} type="image/svg+xml" />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export function ErrorBoundary() {
  const error = useRouteError()
  const { revalidate, state } = useRevalidator()
  const retryable = !isRouteErrorResponse(error) || error.status >= 500
  const missing = isRouteErrorResponse(error) && error.status === 404
  let heading = missing ? 'Page not found' : 'Could not load this page'
  if (isRouteErrorResponse(error) && error.status === 403) {
    heading = error.data?.error ?? 'Access denied'
  }
  return (
    <main className="empty">
      <h1>{heading}</h1>
      {retryable && (
        <Button variant="secondary" disabled={state !== 'idle'} onClick={() => revalidate()}>
          Try again
        </Button>
      )}
      <Link to="/channel" className={buttonClass('primary')}>
        Public channel
      </Link>
    </main>
  )
}

export default function App() {
  return (
    <>
      <Outlet />
      <Notifications />
    </>
  )
}
