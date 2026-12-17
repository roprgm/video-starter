import { Menu as Dropdown } from '@base-ui/react/menu'
import { Check } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'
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
  const menuClass = matchWidth ? styles.wide : styles.menu

  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger
        disabled={!ready}
        className={buttonClass(variant, className)}
        aria-label={label}
        aria-describedby={describedBy}
      >
        {trigger}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Positioner
          className={styles.layer}
          align={align}
          sideOffset={7}
          collisionPadding={8}
        >
          <Dropdown.Popup className={menuClass} aria-label={label}>
            {children}
          </Dropdown.Popup>
        </Dropdown.Positioner>
      </Dropdown.Portal>
    </Dropdown.Root>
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
    <Dropdown.Item className={className} onClick={onSelect}>
      {children}
    </Dropdown.Item>
  )
}

export function MenuAnchor({ children }: { children: ReactElement }) {
  return <Dropdown.LinkItem className={styles.item} render={children} closeOnClick />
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
      <Dropdown.RadioGroup aria-label={menu.label} value={value} onValueChange={onChange}>
        {options.map(option => (
          <Dropdown.RadioItem key={option} className={styles.item} value={option} closeOnClick>
            {renderOption?.(option) ?? option}
            <Dropdown.RadioItemIndicator className={styles.check}>
              <Check />
            </Dropdown.RadioItemIndicator>
          </Dropdown.RadioItem>
        ))}
      </Dropdown.RadioGroup>
    </Menu>
  )
}
