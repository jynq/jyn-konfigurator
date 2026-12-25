const copyWithSelection = (value: string) => {
  const focusedElement = document.activeElement
  const field = document.createElement('textarea')
  field.value = value
  field.readOnly = true
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  field.focus({ preventScroll: true })
  field.select()
  try {
    return document.execCommand('copy')
  } finally {
    field.remove()
    if (focusedElement instanceof HTMLElement) focusedElement.focus({ preventScroll: true })
  }
}

export const copyText = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    if (!copyWithSelection(value)) throw new Error('Copying failed')
  }
}
