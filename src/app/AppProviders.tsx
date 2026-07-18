import type { ReactNode } from 'react'

type AppProvidersProps = {
  children: ReactNode
}

/**
 * Shared application providers (auth, router, etc.) will be composed here.
 * Phase 0 keeps this as a simple pass-through shell.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <>{children}</>
}
