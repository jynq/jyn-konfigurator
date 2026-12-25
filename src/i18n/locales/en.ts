import type { Messages } from './pl.ts'

export const en: Messages = {
  meta: {
    title: 'Made-to-measure shelf – configurator with a live price',
    description: 'Set the size and material of your shelf and watch the drawing and price update instantly.',
  },
  header: {
    brand: 'Made-to-measure shelf',
    language: 'Language',
    switchToLight: 'Switch to light theme',
    switchToDark: 'Switch to dark theme',
  },
  intro: {
    title: 'Design a made-to-measure shelf',
  },
  units: {
    centimeters: 'cm',
    millimeters: 'mm',
  },
  form: {
    title: 'Shelf settings',
    width: 'Width',
    height: 'Height',
    depth: 'Depth',
    material: 'Material',
    thickness: 'Board thickness',
    columns: 'Columns',
    shelves: 'Shelves per column',
    back: 'HDF back panel',
    yes: 'yes',
    no: 'no',
    decrease: (label) => `${label}: fewer`,
    increase: (label) => `${label}: more`,
    inCentimeters: (label) => `${label} in centimetres`,
  },
  materials: {
    'white-board': 'White board',
    'oak-board': 'Oak board',
    'birch-plywood': 'Birch plywood',
    'solid-oak': 'Solid oak',
  },
  notices: {
    'columns-added-for-span': 'We added a column because the shelves would be too long and could sag.',
    'columns-removed-for-width': 'We reduced the number of columns because they would be too narrow.',
    'shelves-removed-for-height': 'We reduced the number of shelves because the gaps would be too small.',
    'value-out-of-range': 'That size was out of range, so we set the nearest possible one.',
    'wall-mount': 'A shelf taller than 120 cm must be fixed to the wall.',
  },
  drawing: {
    view: 'View',
    front: 'Front',
    side: 'Side',
    description: (view, width, height, depth, columns, shelves) =>
      `Shelf drawing, view: ${view}. Width ${width}, height ${height}, depth ${depth}. Columns: ${columns}, shelves per column: ${shelves}.`,
  },
  price: {
    title: 'Price incl. VAT',
    breakdown: 'Details',
    board: 'Board with waste allowance',
    edges: 'Edge banding',
    assembly: 'Cutting and assembly',
    back: 'HDF back',
    fixedFee: 'Design and packaging',
    margin: 'Margin',
    net: 'Net',
    vat: 'VAT 23%',
    demo: 'Prices are examples. This is a demo, not an offer.',
  },
  share: {
    copy: 'Copy link',
    copied: 'Copied',
    failed: 'Copying failed. The link to this shelf is in the address bar.',
  },
  pdf: {
    label: 'PDF',
    download: 'Download PDF',
    preparing: 'Preparing the PDF…',
    failed: 'The PDF could not be prepared. Please try again.',
    openShelf: 'Open this shelf in the configurator',
    fileName: 'shelf',
  },
}
