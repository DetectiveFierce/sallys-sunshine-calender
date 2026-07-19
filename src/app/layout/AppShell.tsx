import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { BrandMark } from '@/shared/components'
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
          <BrandMark size="md" />
          <span className={styles.brandText}>
            <span className={styles.title}>Sally&apos;s Sunshine Calendar</span>
            <span className={styles.tagline}>Family schedule</span>
          </span>
        </NavLink>

        <div className={styles.nav}>
          <nav className={styles.primaryNav} aria-label="Primary">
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
