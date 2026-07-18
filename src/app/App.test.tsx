import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/app/layout/AppShell'
import { CalendarHomePage } from '@/features/calendar/CalendarHomePage'

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => ({
    status: 'signed_in_active',
    user: { uid: 'uid-1', email: 'sally@example.com' },
    member: {
      id: 'uid-1',
      displayName: 'Aunt Sally',
      email: 'sally@example.com',
      role: 'admin',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    errorMessage: null,
    signIn: vi.fn(),
    signOut: vi.fn(),
    clearError: vi.fn(),
  }),
}))

function renderShell() {
  return render(
    <MemoryRouter>
      <AppShell>
        <CalendarHomePage />
      </AppShell>
    </MemoryRouter>,
  )
}

describe('application shell', () => {
  it('renders the application name and primary navigation', () => {
    renderShell()

    expect(
      screen.getByRole('link', { name: /sally's sunshine calendar home/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /primary/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /shared calendar/i })).toBeInTheDocument()
  })

  it('shows the three daytime zones with text labels', () => {
    renderShell()

    expect(screen.getByRole('heading', { name: /morning/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /midday/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /afternoon/i })).toBeInTheDocument()
  })

  it('opens and closes the sample dialog with the keyboard-friendly close control', async () => {
    const user = userEvent.setup()
    renderShell()

    await user.click(screen.getByRole('button', { name: /open sample dialog/i }))
    expect(screen.getByRole('heading', { name: /about this shell/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /close dialog/i }))
    expect(screen.queryByRole('heading', { name: /about this shell/i })).not.toBeInTheDocument()
  })
})
