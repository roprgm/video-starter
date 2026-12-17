import { Link } from 'react-router'
import { icon } from './icon'

export function Brand({ home }: { home: string }) {
  return (
    <Link to={home} className="brand">
      <img src={icon} alt="" />
      Video Studio
    </Link>
  )
}
