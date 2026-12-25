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

export async function registerFonts(document: jsPDF) {
  await Promise.all(
    FONT_FILES.map(async ({ url, fileName, style, weight }) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Font request failed: ${response.status}`)
      const buffer = await response.arrayBuffer()
      document.addFileToVFS(fileName, toBinaryString(buffer))
      document.addFont(fileName, PDF_FONT, style)
      window.document.fonts.add(await new FontFace(PDF_FONT, buffer, { weight }).load())
    }),
  )
}
