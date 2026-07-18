import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthenticatedRoute } from '@/app/AuthenticatedRoute'
import { AppShell } from '@/app/layout/AppShell'
import { CalendarHomePage } from '@/features/calendar/CalendarHomePage'
import { SignOutButton } from '@/features/auth/SignOutButton'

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
            <AppShell headerActions={<SignOutButton />}>
              <CalendarHomePage />
            </AppShell>
          </AuthenticatedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
