import type { ReactNode } from 'react'
import { AccessDeniedPage } from '@/features/auth/AccessDeniedPage'
import { useAuth } from '@/features/auth/useAuth'
import { SignInPage } from '@/features/auth/SignInPage'
import { LoadingState } from '@/shared/components'

export type AuthenticatedRouteProps = {
  children: ReactNode
}

/**
 * Requires Firebase Authentication plus an active member profile.
 * Missing or inactive members are blocked before calendar data is shown.
 */
export function AuthenticatedRoute({ children }: AuthenticatedRouteProps) {
  const { status, errorMessage } = useAuth()

  if (status === 'loading' || status === 'signed_in_loading_member') {
    return <LoadingState message="Checking your access…" />
  }

  if (status === 'signed_out') {
    return <SignInPage />
  }

  if (status === 'signed_in_missing_member') {
    return <AccessDeniedPage reason="missing_member" />
  }

  if (status === 'signed_in_inactive') {
    return <AccessDeniedPage reason="inactive" />
  }

  if (status === 'error') {
    return <AccessDeniedPage reason="error" details={errorMessage} />
  }

  return <>{children}</>
}
