import { ToastRegion, toast } from '@ui-sdk/react/toast'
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

export function notify(message: string) {
  toast(message, { id: 'notice', duration: 2200 })
}

export function Notifications() {
  return <ToastRegion className={styles.toast} maxVisible={1} />
}
