import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AppShell } from '@/app/layout/AppShell'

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

describe('application shell', () => {
  it('renders brand navigation for authenticated layout', () => {
    render(
      <MemoryRouter>
        <AppShell>
          <div>Calendar body</div>
        </AppShell>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: /sally's sunshine calendar home/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /primary/i })).toBeInTheDocument()
    expect(screen.getByText(/calendar body/i)).toBeInTheDocument()
  })
})
