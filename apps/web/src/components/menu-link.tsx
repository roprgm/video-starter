import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { MenuAnchor } from '@/components/ui/menu'

export function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <MenuAnchor>
      <Link to={to}>{children}</Link>
    </MenuAnchor>
  )
}
