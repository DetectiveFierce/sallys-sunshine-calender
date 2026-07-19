import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthenticatedRoute } from '@/app/AuthenticatedRoute'
import { AppShell } from '@/app/layout/AppShell'
import { ExportButton } from '@/features/admin/ExportButton'
import { SignOutButton } from '@/features/auth/SignOutButton'
import { CalendarPage } from '@/features/calendar/CalendarPage'

/**
 * Application routes. Calendar routes require an active family member profile.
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
              <CalendarPage />
            </AppShell>
          </AuthenticatedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
