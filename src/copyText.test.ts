import { afterEach, expect, it, vi } from 'vitest'
import { copyText } from './copyText.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(document, 'execCommand')
})

it('copies through a selection when the clipboard API is missing', async () => {
  let copied = ''
  const execCommand = vi.fn(() => {
    copied = (document.activeElement as HTMLTextAreaElement).value
    return true
  })
  vi.stubGlobal('navigator', {})
  Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true })

  await copyText('http://example.com/?w=180')

  expect(copied).toBe('http://example.com/?w=180')
  expect(document.querySelector('textarea')).toBeNull()
})

it('rejects when no way of copying works', async () => {
  vi.stubGlobal('navigator', {})
  Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true })

  await expect(copyText('text')).rejects.toThrow()
})
