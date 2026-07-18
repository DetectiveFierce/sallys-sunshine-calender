import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('renders children and handles clicks when enabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button type="button" onClick={onClick}>
        Save
      </Button>,
    )

    await user.click(screen.getByRole('button', { name: /save/i }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not fire clicks when disabled', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <Button type="button" disabled onClick={onClick}>
        Save
      </Button>,
    )

    await user.click(screen.getByRole('button', { name: /save/i }))
    expect(onClick).not.toHaveBeenCalled()
  })
})
