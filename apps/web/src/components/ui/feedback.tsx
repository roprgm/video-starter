import styles from './feedback.module.css'

export function Alert({ children, id }: { children: string; id?: string }) {
  if (!children) {
    return null
  }

  return (
    <p id={id} role="alert" className={styles.alert}>
      {children}
    </p>
  )
}

export function Toast({ children }: { children: string }) {
  return (
    <span role="status" className={styles.toast}>
      {children}
    </span>
  )
}
