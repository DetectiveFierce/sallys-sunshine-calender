import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthenticatedRoute } from '@/app/AuthenticatedRoute'
import { AppShell } from '@/app/layout/AppShell'
import { ExportButton } from '@/features/admin/ExportButton'
import { SignOutButton } from '@/features/auth/SignOutButton'
import { LoadingState } from '@/shared/components'

const CalendarPage = lazy(async () => {
  const module = await import('@/features/calendar/CalendarPage')
  return { default: module.CalendarPage }
})

/**
 * Application routes. Calendar routes require an active family member profile.
 * Calendar UI is code-split so auth chrome can load without the full calendar bundle.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AuthenticatedRoute>
            <AppShell
              headerActions={
                <>
                  <ExportButton />
                  <SignOutButton />
                </>
              }
            >
              <Suspense fallback={<LoadingState message="Loading calendar…" />}>
                <CalendarPage />
              </Suspense>
            </AppShell>
          </AuthenticatedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
