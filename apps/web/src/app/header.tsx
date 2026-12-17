import type { ReactNode } from 'react'
import { Brand } from './brand'
import styles from './header.module.css'

export function Header({ home, children }: { home: string; children: ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Brand home={home} />
        {children}
      </div>
    </header>
  )
}
