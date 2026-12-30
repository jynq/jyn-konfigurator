import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { App } from './App.tsx'
import { LANGUAGES, messages } from './i18n/index.ts'

const schemeContent = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')?.content

it.each(LANGUAGES)('renders the $label version', ({ code, label }) => {
  render(<App language={code} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(messages[code].intro.title)
  expect(screen.getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
})

it.each(LANGUAGES)('links the logo to the author in $label', ({ code }) => {
  render(<App language={code} />)
  const logo = screen.getByRole('link', { name: messages[code].header.author })
  expect(logo).toHaveTextContent('<JYN/>')
  expect(logo).toHaveAttribute('href', 'https://jyn.com.pl/')
})

it('remembers the chosen theme even when it matches the system', async () => {
  const user = userEvent.setup()
  render(<App language="en" />)

  await user.click(screen.getByRole('button', { name: messages.en.header.switchToDark }))
  expect(schemeContent()).toBe('dark')
  expect(localStorage.getItem('color-scheme')).toBe('dark')

  await user.click(screen.getByRole('button', { name: messages.en.header.switchToLight }))
  expect(schemeContent()).toBe('light')
  expect(localStorage.getItem('color-scheme')).toBe('light')
})
