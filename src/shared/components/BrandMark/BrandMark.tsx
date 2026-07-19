import { classNames } from '@/shared/styles/classNames'
import styles from './BrandMark.module.css'

export type BrandMarkProps = {
  /** Visual size of the mark badge. */
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClass = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
} as const

const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
} as const

/**
 * Shared sunshine brand mark used in the app header and on the sign-in screen.
 */
export function BrandMark({ size = 'md', className }: BrandMarkProps) {
  const px = iconSize[size]
  return (
    <span className={classNames(styles.mark, sizeClass[size], className)} aria-hidden="true">
      <svg
        className={styles.sunIcon}
        viewBox="0 0 24 24"
        width={px}
        height={px}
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
  )
}
