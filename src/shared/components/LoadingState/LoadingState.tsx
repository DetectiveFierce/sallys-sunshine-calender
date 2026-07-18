import styles from './LoadingState.module.css'

export type LoadingStateProps = {
  message?: string
  /** When true, announces loading status to assistive tech. */
  polite?: boolean
}

export function LoadingState({
  message = 'Loading…',
  polite = true,
}: LoadingStateProps) {
  return (
    <div
      className={styles.root}
      role="status"
      aria-live={polite ? 'polite' : 'assertive'}
      aria-busy="true"
    >
      <div className={styles.spinner} aria-hidden="true" />
      <p className={styles.message}>{message}</p>
    </div>
  )
}
