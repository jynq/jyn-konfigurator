import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../App.tsx'
import { messages } from '../i18n/index.ts'
import { createShelfScene, type PlaceHandle } from '../scene/createShelfScene.ts'
import { downloadShelfPdf } from '../pdf/createShelfPdf.tsx'

vi.mock('../scene/createShelfScene.ts', () => ({ createShelfScene: vi.fn(), MAX_TURN_DEGREES: 40 }))
vi.mock('../pdf/createShelfPdf.tsx', () => ({ downloadShelfPdf: vi.fn() }))

const { header, form, materials, notices, drawing, room, share, pdf } = messages.en
const grossPrice = () => screen.getByTestId('gross-price').textContent
const numberField = (label: string) => screen.getByRole('spinbutton', { name: form.inCentimeters(label) })
const openSection = (name: keyof typeof form.sections) =>
  fireEvent.click(screen.getByRole('tab', { name: form.sections[name] }))
const openView = (name: 'model' | 'front' | 'side') =>
  fireEvent.click(screen.getByRole('radio', { name: drawing[name] }))
const scene = { update: vi.fn(), destroy: vi.fn(), readTurn: vi.fn(() => 15), turnTo: vi.fn() }
const boardsOf = (kind: string) => document.querySelectorAll(`[data-part="${kind}"]`)

describe('Configurator', () => {
  it('shows the default shelf and its price', () => {
    render(<App language="en" />)
    openView('front')
    expect(grossPrice()).toMatch(/1,931\.75/)
    expect(boardsOf('shelf')).toHaveLength(12)
  })

  it('formats the price for Polish', () => {
    render(<App language="pl" />)
    expect(grossPrice()).toMatch(/1\s?931,75\szł/)
  })

  it('updates the drawing and the price when the slider moves', () => {
    render(<App language="en" />)
    const before = grossPrice()
    fireEvent.change(screen.getByRole('slider', { name: form.width }), { target: { value: '100' } })
    expect(grossPrice()).not.toBe(before)
    expect(screen.getByRole('img', { name: /Width 100 cm/ })).toBeInTheDocument()
  })

  it('lets a size be typed without jumping to the limit', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    const field = numberField(form.width)
    await user.clear(field)
    await user.type(field, '12')
    expect(field).toHaveValue(12)
    await user.type(field, '0')
    expect(screen.getByRole('slider', { name: form.width })).toHaveValue('120')
  })

  it('corrects a typed size outside the range', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    const field = numberField(form.height)
    await user.clear(field)
    await user.type(field, '900')
    await user.tab()
    expect(field).toHaveValue(240)
    expect(screen.getByText(notices['value-out-of-range'])).toBeInTheDocument()
  })

  it('resizes the shelf by dragging the drawing', () => {
    render(<App language="en" />)
    openView('front')
    const handle = document.querySelector('[data-handle="horizontal"]')!
    fireEvent.pointerDown(handle, { button: 0, clientX: 500, clientY: 300 })
    fireEvent.pointerMove(handle, { clientX: 474, clientY: 300 })
    const width = screen.getByRole('slider', { name: form.width })
    expect(Number((width as HTMLInputElement).value)).toBeLessThan(180)

    fireEvent.pointerMove(handle, { clientX: -5000, clientY: 300 })
    expect(width).toHaveValue('40')
    expect(screen.queryByText(notices['value-out-of-range'])).not.toBeInTheDocument()

    fireEvent.pointerUp(handle)
    fireEvent.pointerMove(handle, { clientX: 900, clientY: 300 })
    expect(width).toHaveValue('40')
  })

  it('explains an added column', () => {
    render(<App language="en" />)
    openView('front')
    const widthSlider = () => screen.getByRole('slider', { name: form.width })
    fireEvent.change(widthSlider(), { target: { value: '60' } })
    openSection('layout')
    fireEvent.click(screen.getByRole('button', { name: form.decrease(form.columns) }))
    openSection('size')
    fireEvent.change(widthSlider(), { target: { value: '90' } })
    expect(screen.getByText(notices['columns-added-for-span'])).toBeInTheDocument()
    expect(boardsOf('divider')).toHaveLength(1)

    fireEvent.change(widthSlider(), { target: { value: '91' } })
    expect(screen.getByText(notices['columns-added-for-span'])).toBeInTheDocument()

    openSection('material')
    fireEvent.click(screen.getByRole('radio', { name: materials['white-board'] }))
    expect(screen.queryByText(notices['columns-added-for-span'])).not.toBeInTheDocument()
  })

  it('opens the shelf saved in the link', () => {
    window.history.replaceState(null, '', '/?v=1&w=100&h=90&d=30&t=18&c=2&s=1&m=white-board&b=0')
    render(<App language="en" />)
    openView('front')
    expect(screen.getByRole('slider', { name: form.width })).toHaveValue('100')
    openSection('material')
    expect(screen.getByRole('radio', { name: materials['white-board'] })).toBeChecked()
    openSection('layout')
    expect(screen.getByRole('checkbox', { name: form.back })).not.toBeChecked()
    expect(boardsOf('shelf')).toHaveLength(2)
  })

  it('labels the column width on a shelf without boards inside', () => {
    window.history.replaceState(null, '', '/?w=100&c=2&s=0')
    render(<App language="en" />)
    openView('front')
    expect(boardsOf('shelf')).toHaveLength(0)
    expect(screen.getByText('47.3 cm')).toBeInTheDocument()
  })

  it('leaves a clean address until something changes, then saves the shelf in it', async () => {
    render(<App language="en" />)
    expect(window.location.search).toBe('')
    fireEvent.change(screen.getByRole('slider', { name: form.width }), { target: { value: '150' } })
    await waitFor(() => expect(window.location.search).toContain('w=150'))
    expect(screen.getByRole('link', { name: 'PL' }).getAttribute('href')).toContain('w=150')
  })

  it('copies the link to the current shelf', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    fireEvent.change(screen.getByRole('slider', { name: form.height }), { target: { value: '110' } })
    await user.click(screen.getByRole('button', { name: share.copy }))
    expect(await navigator.clipboard.readText()).toContain('h=110')
    expect(await screen.findByRole('button', { name: share.copied })).toBeInTheDocument()
  })

  it('points to the address bar when copying is blocked', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('blocked'))
    render(<App language="en" />)
    await user.click(screen.getByRole('button', { name: share.copy }))
    expect(await screen.findByText(share.failed)).toBeInTheDocument()
    expect(window.location.search).toContain('w=180')
  })

  it('downloads a PDF of the current shelf', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    fireEvent.change(screen.getByRole('slider', { name: form.width }), { target: { value: '150' } })
    await user.click(screen.getByRole('button', { name: pdf.download }))
    await waitFor(() => expect(downloadShelfPdf).toHaveBeenCalledOnce())
    expect(downloadShelfPdf).toHaveBeenCalledWith({
      config: expect.objectContaining({ widthCm: 150 }),
      language: 'en',
      link: expect.stringMatching(/^http.*w=150/),
    })
  })

  it('reports a failed PDF', async () => {
    const user = userEvent.setup()
    vi.mocked(downloadShelfPdf).mockRejectedValueOnce(new Error('offline'))
    render(<App language="en" />)
    await user.click(screen.getByRole('button', { name: pdf.download }))
    expect(await screen.findByText(pdf.failed)).toBeInTheDocument()
  })

  it('changes the material and the view', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    openSection('material')
    const before = grossPrice()
    await user.click(screen.getByRole('radio', { name: materials['solid-oak'] }))
    expect(grossPrice()).not.toBe(before)
    await user.click(screen.getByRole('radio', { name: drawing.side }))
    expect(boardsOf('side')).toHaveLength(1)
  })

  it('shows the 3D shelf and takes it apart', async () => {
    const user = userEvent.setup()
    const update = vi.fn()
    vi.mocked(createShelfScene).mockReturnValue({ ...scene, update })
    render(<App language="en" />)
    await user.click(await screen.findByRole('button', { name: drawing.takeApart }))
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ config: expect.objectContaining({ widthCm: 180 }), isApart: true }),
    )
    expect(screen.getByRole('button', { name: drawing.putTogether })).toBeInTheDocument()

    fireEvent.change(screen.getByRole('slider', { name: form.width }), { target: { value: '150' } })
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ config: expect.objectContaining({ widthCm: 150 }), isApart: true }),
    )
  })

  it('paints the wall and keeps the color in the link', async () => {
    const user = userEvent.setup()
    const update = vi.fn()
    vi.mocked(createShelfScene).mockReturnValue({ ...scene, update })
    render(<App language="en" />)
    openSection('room')
    await user.click(screen.getByRole('radio', { name: room.wallColors.rose }))
    await waitFor(() => expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ wallColor: 'rose' })))
    await user.click(screen.getByRole('checkbox', { name: room.belongings }))
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ hasBelongings: false }))
    await waitFor(() => expect(window.location.search).toContain('r=rose'))
  })

  it('turns the lamp on in the dark theme', async () => {
    const user = userEvent.setup()
    const update = vi.fn()
    vi.mocked(createShelfScene).mockReturnValue({ ...scene, update })
    render(<App language="en" />)
    await waitFor(() => expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ isEvening: false })))
    await user.click(screen.getByRole('button', { name: header.switchToDark }))
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ isEvening: true }))
  })

  it('returns to the front drawing when 3D is not available', async () => {
    vi.mocked(createShelfScene).mockImplementation(() => {
      throw new Error('no WebGL')
    })
    render(<App language="en" />)
    expect(await screen.findByText(drawing.modelFailed)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: drawing.front })).toBeChecked()
    expect(boardsOf('shelf')).toHaveLength(12)
  })

  it('resizes the shelf by dragging a label in the room', async () => {
    let placeHandle: PlaceHandle | undefined
    vi.mocked(createShelfScene).mockImplementation((_canvas, _frame, _state, place) => {
      placeHandle = place
      return { ...scene }
    })
    render(<App language="en" />)
    await waitFor(() => expect(placeHandle).toBeDefined())
    placeHandle?.('widthCm', { left: 300, top: 200, centimetersPerPixel: 0.5, isVisible: true })
    const pill = document.querySelector('[data-pill="horizontal"]')!
    fireEvent.pointerDown(pill, { button: 0, clientX: 500, clientY: 300 })
    fireEvent.pointerMove(pill, { clientX: 440, clientY: 300 })
    expect(screen.getByRole('slider', { name: form.width })).toHaveValue('150')
  })

  it('turns the shelf with the keyboard', async () => {
    vi.mocked(createShelfScene).mockReturnValue(scene)
    render(<App language="en" />)
    const turn = await screen.findByRole('slider', { name: drawing.rotate })
    fireEvent.focus(turn)
    expect(turn).toHaveValue('15')
    fireEvent.change(turn, { target: { value: '-20' } })
    expect(scene.turnTo).toHaveBeenLastCalledWith(-20)
    expect(screen.queryByText(drawing.rotateHint)).not.toBeInTheDocument()
  })

  it('hides the settings and shows them again with a tab', () => {
    render(<App language="en" />)
    fireEvent.click(screen.getByRole('button', { name: form.hideSettings }))
    expect(screen.getByRole('button', { name: form.showSettings })).toHaveAttribute('aria-expanded', 'false')
    openSection('material')
    expect(screen.getByRole('button', { name: form.hideSettings })).toHaveAttribute('aria-expanded', 'true')
  })

  it('moves between the settings with the keyboard', async () => {
    const user = userEvent.setup()
    render(<App language="en" />)
    await user.click(screen.getByRole('tab', { name: form.sections.size }))
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: form.sections.room })).toHaveFocus()
    expect(screen.getByRole('tabpanel', { name: form.sections.room })).toBeInTheDocument()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: form.sections.size })).toHaveAttribute('aria-selected', 'true')
  })
})
