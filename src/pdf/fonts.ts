import type { jsPDF } from 'jspdf'
import boldUrl from '../assets/fonts/space-grotesk-bold.ttf?url'
import regularUrl from '../assets/fonts/space-grotesk-regular.ttf?url'

export const PDF_FONT = 'Space Grotesk PDF'

const FONT_FILES = [
  { url: regularUrl, fileName: 'space-grotesk-regular.ttf', style: 'normal', weight: '400' },
  { url: boldUrl, fileName: 'space-grotesk-bold.ttf', style: 'bold', weight: '700' },
]

function toBinaryString(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => String.fromCharCode(byte)).join('')
}

async function loadFont({ url, fileName, style, weight }: (typeof FONT_FILES)[number]) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Font request failed: ${response.status}`)
  const buffer = await response.arrayBuffer()
  document.fonts.add(await new FontFace(PDF_FONT, buffer, { weight }).load())
  return { fileName, style, content: toBinaryString(buffer) }
}

let loadedFonts: ReturnType<typeof loadFonts> | null = null

const loadFonts = () => Promise.all(FONT_FILES.map(loadFont))

export async function registerFonts(pdf: jsPDF) {
  loadedFonts ??= loadFonts()
  try {
    for (const { fileName, style, content } of await loadedFonts) {
      pdf.addFileToVFS(fileName, content)
      pdf.addFont(fileName, PDF_FONT, style)
    }
  } catch (error) {
    loadedFonts = null
    throw error
  }
}
