# Shelf configurator

**English** | [Polski](README.pl.md)

Made-to-measure shelf configurator: change the size or material and the 3D shelf and price update instantly. Runs entirely in the browser, in Polish and English.

**Live:** https://konfigurator.jyn.com.pl

![Shelf in a furnished 3D room with settings and price](docs/preview.webp)

## Features

- 3D room to rotate, an exploded view of the boards and flat drawings without WebGL
- Resizing with sliders, typed values or by dragging labels on the shelf
- Price calculated from the same parts list as the drawing
- The shelf is saved in the link and exports to a one-page PDF with a QR code

Prices and load limits are examples, not an offer or a structural calculation.

## Installation

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/jynq/jyn-konfigurator.git
cd jyn-konfigurator
npm install
npm run dev
```

## Checks and build

```bash
npm run lint
npm test
npm run build
```

## Structure

| Path             | Contents                                                                |
| ---------------- | ----------------------------------------------------------------------- |
| `src/shelf`      | Rules, parts list, pricing and link, no React (rates in `priceList.ts`) |
| `src/scene`      | 3D shelf and room (three.js)                                            |
| `src/components` | Form, drawings and price                                                |
| `src/pdf`        | PDF export                                                              |
| `src/i18n`       | Polish and English texts                                                |

Every merge to `main` is tested and published to GitHub Pages.
