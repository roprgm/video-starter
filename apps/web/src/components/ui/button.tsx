import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentProps } from 'react'
import styles from './button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'icon' | 'plain'

export function buttonClass(variant: ButtonVariant, className = '') {
  return `${styles[variant]} ${className}`.trim()
}

type ButtonProps = ComponentProps<'button'> & { variant?: ButtonVariant; pending?: boolean }

export function Button({ variant = 'primary', pending, disabled, className, ...props }: ButtonProps) {
  return (
    <BaseButton
      className={buttonClass(variant, className)}
      disabled={disabled || pending}
      focusableWhenDisabled={pending}
      aria-busy={pending}
      {...props}
    />
  )
}
