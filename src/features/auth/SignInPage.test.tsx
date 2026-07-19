import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SignInPage } from './SignInPage'

const signIn = vi.fn()
const clearError = vi.fn()

vi.mock('./useAuth', () => ({
  useAuth: () => ({
    status: 'signed_out',
    user: null,
    member: null,
    errorMessage: null,
    signIn,
    signOut: vi.fn(),
    clearError,
  }),
}))

describe('SignInPage', () => {
  beforeEach(() => {
    signIn.mockReset()
    clearError.mockReset()
    signIn.mockResolvedValue(undefined)
  })

  it('renders username and password fields without a registration path', () => {
    render(<SignInPage />)

    expect(screen.getByRole('heading', { name: /sally's sunshine calendar/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/username/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /sign up|register|create account/i }),
    ).not.toBeInTheDocument()
  })

  it('submits the shared family credentials through the auth provider', async () => {
    const user = userEvent.setup()
    render(<SignInPage />)

    await user.type(screen.getByLabelText(/username/i), 'user')
    await user.type(screen.getByLabelText(/password/i), 'kopps-family')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(signIn).toHaveBeenCalledWith('user', 'kopps-family')
  })
})
