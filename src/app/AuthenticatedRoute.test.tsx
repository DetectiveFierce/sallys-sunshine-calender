import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AuthenticatedRoute } from './AuthenticatedRoute'

const useAuth = vi.fn()

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => useAuth(),
}))

describe('AuthenticatedRoute', () => {
  it('shows a loading state while auth is resolving', () => {
    useAuth.mockReturnValue({
      status: 'loading',
      errorMessage: null,
    })

    render(
      <AuthenticatedRoute>
        <div>Calendar content</div>
      </AuthenticatedRoute>,
    )

    expect(screen.getByText(/checking your access/i)).toBeInTheDocument()
    expect(screen.queryByText(/calendar content/i)).not.toBeInTheDocument()
  })

  it('renders children for active members', () => {
    useAuth.mockReturnValue({
      status: 'signed_in_active',
      errorMessage: null,
    })

    render(
      <AuthenticatedRoute>
        <div>Calendar content</div>
      </AuthenticatedRoute>,
    )

    expect(screen.getByText(/calendar content/i)).toBeInTheDocument()
  })

  it('blocks inactive members', () => {
    useAuth.mockReturnValue({
      status: 'signed_in_inactive',
      errorMessage: null,
      user: { email: 'inactive@example.com' },
      signOut: vi.fn(),
    })

    render(
      <AuthenticatedRoute>
        <div>Calendar content</div>
      </AuthenticatedRoute>,
    )

    expect(screen.getByRole('heading', { name: /account not active/i })).toBeInTheDocument()
    expect(screen.queryByText(/calendar content/i)).not.toBeInTheDocument()
  })
})
