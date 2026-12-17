import { Toast } from '@base-ui/react/toast'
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

const notifications = Toast.createToastManager()

export function notify(message: string) {
  notifications.add({ title: message })
}

function Notices() {
  const { toasts } = Toast.useToastManager()
  return (
    <Toast.Portal>
      <Toast.Viewport className={styles.viewport}>
        {toasts.map(toast => (
          <Toast.Root key={toast.id} toast={toast} className={styles.toast}>
            <Toast.Content>
              <Toast.Title />
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  )
}

export function Notifications() {
  return (
    <Toast.Provider toastManager={notifications} timeout={2200} limit={1}>
      <Notices />
    </Toast.Provider>
  )
}
