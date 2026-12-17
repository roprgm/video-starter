import { ArrowUpRight, ChevronDown, CloudUpload, Film, Globe2, LibraryBig } from 'lucide-react'
import { Link, NavLink, useMatch } from 'react-router'
import { useActiveCount } from '@app/video/react/upload'
import { MenuLink } from '@/components/menu-link'
import { Menu } from '@/components/ui/menu'
import { paths } from '@/paths'
import { Brand } from './brand'
import styles from './header.module.css'

function Workspace() {
  const avatar = (
    <>
      <span className={styles.avatar} />
      <ChevronDown size={15} />
    </>
  )

  return (
    <Menu label="Workspace menu" trigger={avatar} className={styles.workspace}>
      <MenuLink to={paths.library}>
        <Film />
        Video library
      </MenuLink>
      <MenuLink to={paths.uploads}>
        <CloudUpload />
        Uploads
      </MenuLink>
      <MenuLink to={paths.channel}>
        <Globe2 />
        Public channel
      </MenuLink>
    </Menu>
  )
}

type HeaderProps = { admin: boolean; canManage?: boolean }

export function Header({ admin, canManage }: HeaderProps) {
  const watching = useMatch(paths.video)
  const active = useActiveCount()
  const badge = active > 99 ? '99+' : active
  const home = admin ? paths.library : paths.channel
  const libraryClass = watching ? 'active' : undefined

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Brand home={home} />

        {admin && (
          <>
            <nav className={styles.nav}>
              <NavLink to={paths.library} end className={libraryClass}>
                <LibraryBig />
                Library
              </NavLink>
              <NavLink to={paths.uploads}>
                <CloudUpload />
                Uploads
                {active > 0 && <span className={styles.badge}>{badge}</span>}
              </NavLink>
            </nav>

            <div className={styles.end}>
              <Link to={paths.channel} className={styles.channelLink}>
                View channel
                <ArrowUpRight size={16} />
              </Link>
              <Workspace />
            </div>
          </>
        )}

        {!admin && canManage && (
          <Link className={styles.channelLink} to={paths.library}>
            Video library
            <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </header>
  )
}
