import { ArrowUpRight, ChevronDown, CloudUpload, Film, Globe2, LibraryBig } from 'lucide-react'
import { Link, NavLink, useMatch } from 'react-router'
import { useActiveCount } from '@app/video/react/upload'
import { Brand } from './brand'
import { paths } from '@/paths'
import { Popover } from '@/components/ui'

function Workspace() {
  const avatar = (
    <>
      <span className="avatar" />
      <ChevronDown size={15} />
    </>
  )

  return (
    <Popover label="Workspace menu" trigger={avatar} className="workspace">
      <Link to={paths.library}>
        <Film />
        Video library
      </Link>
      <Link to={paths.uploads}>
        <CloudUpload />
        Uploads
      </Link>
      <Link to={paths.channel}>
        <Globe2 />
        Public channel
      </Link>
    </Popover>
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
    <header>
      <div className="header-inner">
        <Brand home={home} />

        {admin && (
          <>
            <nav>
              <NavLink to={paths.library} end className={libraryClass}>
                <LibraryBig />
                Library
              </NavLink>
              <NavLink to={paths.uploads}>
                <CloudUpload />
                Uploads
                {active > 0 && <span className="badge">{badge}</span>}
              </NavLink>
            </nav>

            <div className="header-end">
              <Link to={paths.channel} className="channel-link">
                View channel
                <ArrowUpRight size={16} />
              </Link>
              <Workspace />
            </div>
          </>
        )}

        {!admin && canManage && (
          <Link className="channel-link push" to={paths.library}>
            Video library
            <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </header>
  )
}
