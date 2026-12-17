import * as UI from '@ui-sdk/react/button'
import styles from './button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'icon' | 'plain'

export function buttonClass(variant: ButtonVariant, className = '') {
  return `${styles[variant]} ${className}`.trim()
}

type ButtonProps = Omit<UI.ButtonProps, 'className' | 'render'> & {
  className?: string
  variant?: ButtonVariant
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return <UI.Button className={buttonClass(variant, className)} {...props} />
}
