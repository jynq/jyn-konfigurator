# jyn-konfigurator

Made-to-measure shelf configurator: change the size or material and the 3D shelf and price update instantly. Runs entirely in the browser, in Polish and English.

**Live:** https://konfigurator.jyn.com.pl

![Shelf in a furnished 3D room with settings and price](docs/preview.webp)

- 3D room to rotate, with four wall colors and evening light in the dark theme
- The shelf comes apart into boards with one click
- Resize with sliders, typed values or by dragging the labels on the shelf
- Flat drawings as a fallback without WebGL
- Size rules that add or remove columns and shelves when needed
- Price breakdown calculated from the same parts list as the drawing
- The whole shelf is saved in the link
- One-page PDF with the drawing, price and a QR code

Prices and load limits are examples, not an offer or a structural calculation.

## Development

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

| Path                     | Contents                                      |
| ------------------------ | --------------------------------------------- |
| `src/shelf`              | Rules, parts list, pricing and link, no React |
| `src/shelf/priceList.ts` | Demo rates, edit them here                    |
| `src/i18n`               | Polish and English texts                      |
| `src/scene`              | 3D shelf and room, three.js, loaded on demand |
| `src/components`         | Form, drawings and price                      |
| `src/pdf`                | PDF export, loaded on demand                  |

Every merge to `main` is tested and published to GitHub Pages.
