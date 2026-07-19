import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { classNames } from '@/shared/styles/classNames'
import styles from './AppShell.module.css'

export type AppShellProps = {
  children: ReactNode
  /** Optional actions rendered on the right side of the header (e.g. sign out). */
  headerActions?: ReactNode
}

/**
 * Authenticated application chrome: brand, primary navigation, and page content.
 * Feature-specific data loading stays outside this component.
 */
export function AppShell({ children, headerActions }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <NavLink
          to="/"
          className={styles.brandLink ?? ''}
          aria-label="Sally's Sunshine Calendar home"
        >
          <span className={styles.mark} aria-hidden="true">
            <svg
              className={styles.sunIcon}
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="12" cy="12" r="4" fill="currentColor" />
              <g stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M12 2.5v2.25" />
                <path d="M12 19.25V21.5" />
                <path d="M2.5 12h2.25" />
                <path d="M19.25 12H21.5" />
                <path d="M5.28 5.28l1.59 1.59" />
                <path d="M17.13 17.13l1.59 1.59" />
                <path d="M5.28 18.72l1.59-1.59" />
                <path d="M17.13 6.87l1.59-1.59" />
              </g>
            </svg>
          </span>
          <span className={styles.brandText}>
            <span className={styles.title}>Sally&apos;s Sunshine Calendar</span>
            <span className={styles.tagline}>Family schedule</span>
          </span>
        </NavLink>

        <div className={styles.nav}>
          <nav aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                classNames(styles.navLink, isActive && styles.navLinkActive)
              }
            >
              Calendar
            </NavLink>
          </nav>
          {headerActions}
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <p>Private family calendar</p>
      </footer>
    </div>
  )
}
