import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import About from './About'
import Landing from '../landing/Landing'
import SiteFooter from '../shared/SiteFooter'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('About page', () => {
  it('describes the class and shows the photo with alt text', () => {
    render(<About />)
    expect(screen.getByRole('heading', { level: 1, name: "Hi, I'm Lyman Hurd" })).toBeDefined()
    expect(screen.getByRole('heading', { name: 'The Mathematics of Games' })).toBeDefined()
    expect(screen.getByRole('img').getAttribute('alt')).toMatch(/soap bubble/)
    expect(screen.getByRole('link', { name: 'Chomp' }).getAttribute('href')).toBe('/chomp/')
  })

  it('is linked from the home page and the footer', () => {
    render(<Landing />)
    expect(screen.getByText(/work in progress/)).toBeDefined()
    for (const link of screen.getAllByRole('link', { name: 'About' })) {
      expect(link.getAttribute('href')).toBe('/about/')
    }
    cleanup()
    render(<SiteFooter />)
    expect(screen.getByRole('link', { name: 'About' }).getAttribute('href')).toBe('/about/')
  })
})
