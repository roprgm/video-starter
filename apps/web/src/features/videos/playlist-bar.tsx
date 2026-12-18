import {
  ArrowDownUp, CheckSquare, ChevronDown, Ellipsis, ListMinus, ListPlus, ListVideo,
  Pencil, Plus, Trash2, X,
} from 'lucide-react'
import type { Ref } from 'react'
import type { Playlist, PlaylistChange } from '@app/video'
import { Button } from '@/components/ui/button'
import { ChoiceMenu, Menu, MenuItem } from '@/components/ui/menu'
import styles from './playlist-bar.module.css'

export type PlaylistAction = PlaylistChange['type']

type PlaylistBarProps = {
  ref: Ref<HTMLDivElement>
  playlists: Playlist[]
  current?: Playlist
  count: number
  matches: number
  selected: number
  choose: (id: string) => void
  selectAll: () => void
  clear: () => void
  open: (action: PlaylistAction) => void
}

export function PlaylistBar({
  ref, playlists, current, count, matches, selected, choose, selectAll, clear, open,
}: PlaylistBarProps) {
  const name = current?.name ?? 'All videos'
  const selecting = selected > 0
  const selectLabel =
    matches === 1 ? 'Select the visible video' : `Select all ${matches} visible videos`

  return (
    <div ref={ref} className={styles.bar} role="group" aria-label="Playlists">
      {!selecting && (
        <>
          <ChoiceMenu
            className={styles.picker}
            label={`Playlist, ${name}`}
            align="start"
            options={['', ...playlists.map(list => list.id)]}
            value={current?.id ?? ''}
            onChange={choose}
            renderOption={id => playlists.find(list => list.id === id)?.name ?? 'All videos'}
            trigger={
              <>
                <ListVideo size={18} />
                <span title={name}>{name}</span>
                <ChevronDown size={15} />
              </>
            }
          />
          {!current && (
            <Button
              variant="plain"
              aria-label="New playlist"
              title="New playlist"
              onClick={() => open('create')}
            >
              <Plus size={16} />
              <span className={styles.label}>New playlist</span>
            </Button>
          )}
          {current && (
            <>
              <Menu
                label="Playlist actions"
                variant="icon"
                trigger={<Ellipsis size={19} />}
                align="start"
              >
                <MenuItem onSelect={() => open('rename')}>
                  <Pencil />
                  Rename playlist
                </MenuItem>
                <MenuItem danger onSelect={() => open('delete')}>
                  <Trash2 />
                  Delete playlist
                </MenuItem>
              </Menu>
              <Button
                variant="plain"
                aria-label="Reorder playlist"
                title="Reorder playlist"
                disabled={count < 2}
                onClick={() => open('order')}
              >
                <ArrowDownUp size={16} />
                <span className={styles.label}>Reorder</span>
              </Button>
            </>
          )}
        </>
      )}
      {selecting && (
        <>
          <Button variant="icon" aria-label="Clear selection" onClick={clear}>
            <X size={18} />
          </Button>
          <span className={styles.count} role="status">
            {selected} selected
          </span>
          <Button variant="plain" aria-label="Add to playlist" onClick={() => open('add')}>
            <ListPlus size={18} />
            <span>
              Add<span className={styles.detail}> to playlist</span>
            </span>
          </Button>
          {current && (
            <Button
              variant="plain"
              aria-label={`Remove from ${name}`}
              title={`Remove from ${name}`}
              onClick={() => open('remove')}
            >
              <ListMinus size={18} />
              <span>Remove</span>
            </Button>
          )}
        </>
      )}
      {matches > 0 && (
        <Button
          className={styles.all}
          variant="plain"
          aria-label={selectLabel}
          disabled={matches === selected}
          onClick={selectAll}
        >
          <CheckSquare size={16} />
          <span>Select all</span>
        </Button>
      )}
    </div>
  )
}
