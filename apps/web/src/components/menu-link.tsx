import type { ReactNode } from 'react'
import { useHref, useLinkClickHandler } from 'react-router'
import { MenuAnchor } from '@/components/ui/menu'

export function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  const href = useHref(to)
  const navigate = useLinkClickHandler(to)

  return (
    <MenuAnchor href={href} onClick={navigate}>
      {children}
    </MenuAnchor>
  )
}
