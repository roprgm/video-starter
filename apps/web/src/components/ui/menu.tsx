import {
  Menu as Dropdown,
  MenuButton,
  MenuItem as Item,
  MenuRadioGroup,
  type ClickEvent,
} from '@szhsin/react-menu'
import { Check } from 'lucide-react'
import { useRef, type KeyboardEvent, type MouseEventHandler, type ReactNode } from 'react'
import { buttonClass, type ButtonVariant } from './button'
import { useHydrated } from './use-hydrated'
import styles from './menu.module.css'

type MenuProps = {
  label: string
  trigger: ReactNode
  variant?: ButtonVariant
  className?: string
  align?: 'start' | 'end'
  matchWidth?: boolean
  describedBy?: string
  children: ReactNode
}

export function Menu({
  label,
  trigger,
  variant = 'plain',
  className,
  align = 'end',
  matchWidth,
  describedBy,
  children,
}: MenuProps) {
  const ready = useHydrated()
  const button = useRef<HTMLButtonElement>(null)
  const pointer = useRef(false)
  const menuClass = matchWidth ? styles.wide : styles.menu

  // React Menu delays focus. A quick outside click must dismiss the menu immediately.
  function focusPointerMenu(menu: HTMLUListElement | null) {
    if (menu && pointer.current) {
      menu.focus({ preventScroll: true })
      pointer.current = false
    }
  }

  function restoreFocus(event: ClickEvent) {
    if (!event.key) {
      button.current?.focus({ preventScroll: true })
    }
  }

  function keepDialogOpen(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
    }
  }

  return (
    <div className={styles.anchor}>
      <Dropdown
        ref={focusPointerMenu}
        aria-label={label}
        menuButton={
          <MenuButton
            ref={button}
            disabled={!ready}
            onClick={event => {
              pointer.current = event.detail > 0
            }}
            className={buttonClass(variant, className)}
            aria-label={label}
            aria-describedby={describedBy}
          >
            {trigger}
          </MenuButton>
        }
        className={styles.layer}
        menuClassName={menuClass}
        align={align}
        position="anchor"
        overflow="auto"
        gap={7}
        boundingBoxPadding="8"
        viewScroll="auto"
        unmountOnClose
        onItemClick={restoreFocus}
        onKeyDown={keepDialogOpen}
      >
        {children}
      </Dropdown>
    </div>
  )
}

type MenuItemProps = {
  children: ReactNode
  onSelect: () => void
  danger?: boolean
}

export function MenuItem({ children, onSelect, danger }: MenuItemProps) {
  const className = danger ? styles.danger : styles.item
  return (
    <Item className={className} onClick={onSelect}>
      {children}
    </Item>
  )
}

type MenuAnchorProps = {
  href: string
  onClick?: MouseEventHandler<HTMLAnchorElement>
  children: ReactNode
}

export function MenuAnchor({ href, onClick, children }: MenuAnchorProps) {
  return (
    <Item className={styles.item} href={href} onClickCapture={onClick}>
      {children}
    </Item>
  )
}

type ChoiceMenuProps<T extends string> = Omit<MenuProps, 'children'> & {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  renderOption?: (value: T) => ReactNode
}

export function ChoiceMenu<T extends string>({
  options,
  value,
  onChange,
  renderOption,
  ...menu
}: ChoiceMenuProps<T>) {
  return (
    <Menu {...menu}>
      <MenuRadioGroup aria-label={menu.label} value={value} className={styles.options}>
        {options.map(option => (
          <Item
            key={option}
            type="radio"
            className={styles.item}
            value={option}
            onClick={() => onChange(option)}
          >
            {renderOption?.(option) ?? option}
            {value === option && <Check className={styles.check} />}
          </Item>
        ))}
      </MenuRadioGroup>
    </Menu>
  )
}
