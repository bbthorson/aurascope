import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { BottomNav } from './bottom-nav'

afterEach(() => {
  cleanup()
})

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}))

describe('BottomNav', () => {
  it('renders links with accessible labels', () => {
    render(<BottomNav />)

    // We expect these to exist via aria-label since visual text is hidden
    expect(screen.getByRole('link', { name: 'Home' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Grimoire' })).toBeDefined()
    expect(screen.getByRole('link', { name: 'Settings' })).toBeDefined()
  })

  it('indicates the current page', () => {
    render(<BottomNav />)

    // The mock returns '/dashboard', so Home should be active
    const homeLink = screen.getByRole('link', { name: 'Home' })
    expect(homeLink.getAttribute('aria-current')).toBe('page')

    const settingsLink = screen.getByRole('link', { name: 'Settings' })
    expect(settingsLink.getAttribute('aria-current')).toBeNull()
  })
})
