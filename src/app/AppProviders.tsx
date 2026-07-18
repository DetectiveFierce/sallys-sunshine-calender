import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'

type AppProvidersProps = {
  children: ReactNode
}

/**
 * Shared application providers. Auth and member context join here in Phase 2.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <BrowserRouter>{children}</BrowserRouter>
}
