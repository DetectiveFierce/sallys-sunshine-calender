import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'

describe('Field', () => {
  it('associates the label with the control', () => {
    render(<Field label="Email" name="email" type="email" />)

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
  })

  it('shows validation errors next to the field', () => {
    render(<Field label="Title" name="title" error="Title is required" />)

    expect(screen.getByRole('alert')).toHaveTextContent(/title is required/i)
    expect(screen.getByLabelText(/title/i)).toHaveAttribute('aria-invalid', 'true')
  })
})
