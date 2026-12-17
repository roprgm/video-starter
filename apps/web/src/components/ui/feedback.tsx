import styles from './feedback.module.css'

export function Alert({ children }: { children: string }) {
  if (!children) {
    return null
  }

  return (
    <p role="alert" className={styles.alert}>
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
