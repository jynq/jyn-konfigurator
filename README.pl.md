# Shelf configurator

[English](README.md) | **Polski**

Konfigurator półek na wymiar: po zmianie rozmiaru lub materiału półka 3D i cena aktualizują się od razu. Działa w całości w przeglądarce, po polsku i angielsku.

**Na żywo:** https://konfigurator.jyn.com.pl

![Półka w umeblowanym pokoju 3D z ustawieniami i ceną](docs/preview.webp)

## Funkcje

- obracany pokój 3D, rozłożenie półki na deski i płaskie rysunki bez WebGL
- zmiana wymiarów suwakami, wpisaną wartością lub przeciąganiem etykiet na półce
- cena liczona z tej samej listy części co rysunek
- półka zapisana w linku i eksport do jednostronicowego PDF z kodem QR

Ceny i nośności są przykładowe; to nie oferta ani obliczenia konstrukcyjne.

## Instalacja

Wymaga Node.js 22.12 lub nowszego.

```bash
git clone https://github.com/jynq/jyn-konfigurator.git
cd jyn-konfigurator
npm install
npm run dev
```

## Testy i build

```bash
npm run lint
npm test
npm run build
```

## Struktura

| Ścieżka          | Zawartość                                                                 |
| ---------------- | ------------------------------------------------------------------------- |
| `src/shelf`      | Reguły, lista części, cennik i link, bez Reacta (stawki w `priceList.ts`) |
| `src/scene`      | Półka i pokój 3D (three.js)                                               |
| `src/components` | Formularz, rysunki i cena                                                 |
| `src/pdf`        | Eksport PDF                                                               |
| `src/i18n`       | Teksty po polsku i angielsku                                              |

Każdy merge do `main` jest testowany i publikowany na GitHub Pages.
