import {
  Menu as Dropdown,
  MenuContent,
  MenuItem as Item,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@ui-sdk/react/menu'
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
    <Dropdown modal={false}>
      <MenuTrigger
        disabled={!ready}
        className={buttonClass(variant, className)}
        aria-label={label}
        aria-describedby={describedBy}
      >
        {trigger}
      </MenuTrigger>
      <MenuContent
        className={menuClass}
        aria-label={label}
        align={align}
        sideOffset={7}
        collisionPadding={8}
      >
        {children}
      </MenuContent>
    </Dropdown>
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
    <Item className={className} onSelect={onSelect}>
      {children}
    </Item>
  )
}

export function MenuAnchor({ children }: { children: ReactElement }) {
  return <Item className={styles.item} render={children} closeOnSelect />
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
      <MenuRadioGroup aria-label={menu.label} value={value} onValueChange={onChange}>
        {options.map(option => (
          <MenuRadioItem key={option} className={styles.item} value={option} closeOnSelect>
            {renderOption?.(option) ?? option}
            <MenuItemIndicator className={styles.check}>
              <Check />
            </MenuItemIndicator>
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </Menu>
  )
}
