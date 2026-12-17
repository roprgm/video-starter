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
    // Keep low-only and high-only choices when cropping changes their pixel sizes.
    const selected = heights.filter((_, index) => {
      if (heights.length !== source.heights.length) {
        return true
      }
      return draft.heights.includes(source.heights[index])
    })
    editDraft(key, {
      ...clip,
      preview,
      heights: selected,
      info: { ...source, heights, preview: frame },
    })
  }
  return <ClipEditor file={file} initial={draft} source={info} commit={commit} close={close} />
}
