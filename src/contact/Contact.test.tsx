import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Contact from './Contact'
import { CONTACT_ENDPOINT, mailtoFor } from './contactForm'
import Landing from '../landing/Landing'
import Computing from '../computing/Computing'
import { sectionFromVisit, sectionOfPath, withFrom } from '../shared/section'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

async function fillAndSend() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/Your name/), 'Ada')
  await user.type(screen.getByLabelText('Your email'), 'ada@example.com')
  await user.type(screen.getByLabelText('Message'), 'Hello there')
  await user.click(screen.getByRole('button', { name: 'Send message' }))
}

describe('Contact page', () => {
  it('posts the form to the script and thanks the visitor', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    render(<Contact />)
    await fillAndSend()
    expect(await screen.findByText(/your message is on its way/)).toBeDefined()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(CONTACT_ENDPOINT)
    const data = init.body as FormData
    expect(data.get('email')).toBe('ada@example.com')
    expect(data.get('message')).toBe('Hello there')
    expect(data.get('website')).toBe('')
  })

  it('offers a mailto link holding the message when sending fails', async () => {
    // A host without PHP serves the script as text: not JSON.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<?php ...', { status: 200 })))
    render(<Contact />)
    await fillAndSend()
    const alert = await screen.findByRole('alert')
    const link = within(alert).getByRole('link', { name: /email app/ })
    expect(link.getAttribute('href')).toBe(mailtoFor('Ada', 'Hello there'))
    expect(link.getAttribute('href')).toContain('body=Hello%20there')
  })
})

describe('Contact page errors', () => {
  it('shows what failed on the server, and says when the hourly limit was hit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: 'mail', detail: 'password: 535 Authentication failed' }), { status: 500 })))
    render(<Contact />)
    await fillAndSend()
    expect((await screen.findByRole('alert')).textContent).toContain('Details: password: 535 Authentication failed')
    cleanup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: 'rate' }), { status: 429 })))
    render(<Contact />)
    await fillAndSend()
    expect((await screen.findByRole('alert')).textContent).toMatch(/too many messages/)
  })
})

describe('sections', () => {
  it('knows which section a path belongs to', () => {
    expect(sectionOfPath('/computing/')).toBe('computing')
    expect(sectionOfPath('/computing/collatz/')).toBe('computing')
    expect(sectionOfPath('/nim/')).toBe('games')
    expect(sectionOfPath('/computingx/')).toBe('games')
  })

  it('remembers where a shared page was opened from', () => {
    const origin = 'https://lymanslogicgames.com'
    expect(sectionFromVisit('?from=computing', '', origin)).toBe('computing')
    expect(sectionFromVisit('', `${origin}/computing/cellular-automata/`, origin)).toBe('computing')
    expect(sectionFromVisit('', `${origin}/nim/`, origin)).toBe('games')
    expect(sectionFromVisit('', 'https://elsewhere.example/computing/', origin)).toBe('games')
    expect(sectionFromVisit('', '', origin)).toBe('games')
    expect(withFrom('/about/', 'computing')).toBe('/about/?from=computing')
    expect(withFrom('/about/', 'games')).toBe('/about/')
  })
})

describe('landing page menus', () => {
  const menu = () =>
    within(screen.getByRole('navigation', { name: 'Site' }))
      .getAllByRole('link')
      .map(a => a.textContent?.replace(/\s*↗.*$/, '').trim())

  it('match on both courses, with a Store link', () => {
    render(<Landing />)
    const games = menu()
    const store = within(screen.getByRole('navigation', { name: 'Site' })).getByRole('link', { name: /Store/ })
    expect(store.getAttribute('href')).toContain('teacherspayteachers.com/store/lymans-logic-games')
    cleanup()
    render(<Computing />)
    expect(menu()).toEqual(games)
    expect(games).toEqual(['Games', 'Computing', 'About', 'Contact', 'Store'])
  })

  it('send About and Contact from Computing back to Computing', () => {
    render(<Computing />)
    const nav = within(screen.getByRole('navigation', { name: 'Site' }))
    expect(nav.getByRole('link', { name: 'About' }).getAttribute('href')).toBe('/about/?from=computing')
    expect(nav.getByRole('link', { name: 'Contact' }).getAttribute('href')).toBe('/contact/?from=computing')
    expect(nav.getByRole('link', { name: 'Computing' }).getAttribute('href')).toBe('#lessons')
  })
})
