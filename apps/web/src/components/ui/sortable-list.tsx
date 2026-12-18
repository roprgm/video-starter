import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { useState } from 'react'
import { Button } from './button'
import styles from './sortable-list.module.css'

type Item = { id: string; title: string }
type Move = (from: number, to: number) => void
type RowProps = { item: Item; index: number; last: boolean; move: Move }

function SortableRow({ item, index, last, move }: RowProps) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.id, index })

  return (
    <li className={styles.row} ref={ref} data-dragging={isDragging || undefined}>
      <span className={styles.position}>{index + 1}</span>
      <span className={styles.title} title={item.title}>
        {item.title}
      </span>
      <Button
        variant="icon"
        aria-label={`Move ${item.title} up`}
        aria-disabled={index === 0}
        onClick={() => move(index, index - 1)}
      >
        <ArrowUp size={17} />
      </Button>
      <Button
        variant="icon"
        aria-label={`Move ${item.title} down`}
        aria-disabled={last}
        onClick={() => move(index, index + 1)}
      >
        <ArrowDown size={17} />
      </Button>
      <button
        ref={handleRef}
        type="button"
        className={styles.handle}
        aria-label={`Reorder ${item.title}`}
      >
        <GripVertical size={18} />
      </button>
    </li>
  )
}

type SortableListProps<T> = { items: T[]; onChange: (items: T[]) => void }

export function SortableList<T extends Item>({ items, onChange }: SortableListProps<T>) {
  const [announcement, announce] = useState('')

  function move(from: number, to: number) {
    if (to === from || to < 0 || to >= items.length) {
      return
    }
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
    announce(`${item.title} moved to position ${to + 1} of ${items.length}.`)
  }

  function drop({ operation, canceled }: DragEndEvent) {
    const { source } = operation
    if (!canceled && isSortable(source)) {
      move(source.initialIndex, source.index)
    }
  }

  return (
    <DragDropProvider onDragEnd={drop}>
      <ol className={styles.list}>
        {items.map((item, index) => (
          <SortableRow
            key={item.id}
            item={item}
            index={index}
            last={index === items.length - 1}
            move={move}
          />
        ))}
      </ol>
      <span className={styles.announcement} role="status">{announcement}</span>
    </DragDropProvider>
  )
}
