import { availableHeights, queuePreview, type Edits } from '@app/video/editor'
import { editDraft, type Draft } from '@app/video/upload'
import { ClipEditor, type Clip } from '@/features/editor/clip-editor'

export function EditUpload({ draft, close }: { draft: Draft; close: () => void }) {
  const { info, file, key } = draft
  if (!info) {
    return null
  }
  const source = info

  async function commit(clip: Clip & { edits: Edits }, frame: string) {
    const heights = await availableHeights(source, clip.edits)
    const preview = await queuePreview(source, clip.edits, frame)
    // Keep the user's preference even through a crop with only one available quality.
    let selected = heights
    if (draft.singleQuality) {
      selected = draft.singleQuality === 'low' ? heights.slice(0, 1) : heights.slice(-1)
    } else if (!draft.heights.length && heights.length > 1) {
      selected = []
    }
    editDraft(key, {
      ...clip,
      preview,
      heights: selected,
      info: { ...source, heights, preview: frame },
    })
  }
  return <ClipEditor file={file} initial={draft} source={info} commit={commit} close={close} />
}
