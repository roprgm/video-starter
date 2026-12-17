import { Upload } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Video } from '@app/video'
import { invalidateVideos } from '@app/video/upload'
import { buttonClass } from '@/components/ui/button'
import { paths } from '@/paths'
import { Actions, useVideoDialog } from './actions'
import { VisibilityFilter, type Filter } from './filters'
import { Library } from './library'
import type { Layout } from './library-layout'

type StudioLibraryProps = {
  initial?: Video[]
  initialLayout: Layout
}

export function StudioLibrary({ initial, initialLayout }: StudioLibraryProps) {
  const [filter, setFilter] = useState<Filter>('all')
  const { openDialog, dialog } = useVideoDialog(invalidateVideos)

  return (
    <Library
      admin
      initial={initial}
      initialLayout={initialLayout}
      headerAction={
        <Link className={buttonClass('primary')} to={paths.uploads}>
          <Upload size={17} />
          Upload video
        </Link>
      }
      filterControl={<VisibilityFilter filter={filter} onChange={setFilter} />}
      hasExtraFilter={filter !== 'all'}
      matchesFilter={video => filter === 'all' || filter === video.visibility}
      onClearExtraFilter={() => setFilter('all')}
      renderCardActions={video => <Actions video={video} openDialog={openDialog} />}
      emptyAction={
        <Link to={paths.uploads} className={buttonClass('primary')}>
          Upload your first video
        </Link>
      }
      dialog={dialog}
    />
  )
}
