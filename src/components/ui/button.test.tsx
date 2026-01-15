import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Button } from './button'

describe('Button', () => {
  it('renders accessible loading text when loading', () => {
    render(<Button isLoading>Click me</Button>)

    // This should find the text "Loading..." (visually hidden)
    expect(screen.getByText('Loading...')).toBeTruthy()
  })
})
