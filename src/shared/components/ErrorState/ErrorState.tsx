import type { ReactNode } from 'react'
import styles from './ErrorState.module.css'

export type ErrorStateProps = {
  title?: string
  message: string
  actions?: ReactNode
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  actions,
}: ErrorStateProps) {
  return (
    <div className={styles.root} role="alert">
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  )
}
