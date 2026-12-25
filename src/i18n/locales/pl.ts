export const pl = {
  meta: {
    title: 'Regał na wymiar – konfigurator z ceną na żywo',
    description: 'Ustaw wymiary i materiał regału, a rysunek i cena zmienią się od razu.',
  },
  header: {
    brand: 'Regał na wymiar',
    language: 'Język',
    switchToLight: 'Włącz jasny motyw',
    switchToDark: 'Włącz ciemny motyw',
  },
  intro: {
    title: 'Zaprojektuj regał na wymiar',
  },
  units: {
    centimeters: 'cm',
    millimeters: 'mm',
  },
  form: {
    title: 'Ustawienia regału',
    width: 'Szerokość',
    height: 'Wysokość',
    depth: 'Głębokość',
    material: 'Materiał',
    thickness: 'Grubość płyty',
    columns: 'Kolumny',
    shelves: 'Półki w kolumnie',
    back: 'Plecy z płyty HDF',
    yes: 'tak',
    no: 'nie',
    decrease: (label: string) => `${label}: mniej`,
    increase: (label: string) => `${label}: więcej`,
    inCentimeters: (label: string) => `${label} w centymetrach`,
  },
  materials: {
    'white-board': 'Biała płyta',
    'oak-board': 'Płyta dąb',
    'birch-plywood': 'Sklejka brzozowa',
    'solid-oak': 'Lity dąb',
  },
  notices: {
    'columns-added-for-span': 'Dodaliśmy kolumnę, bo półka byłaby za długa i mogłaby się ugiąć.',
    'columns-removed-for-width': 'Zmniejszyliśmy liczbę kolumn, bo byłyby za wąskie.',
    'shelves-removed-for-height': 'Zmniejszyliśmy liczbę półek, bo odstępy byłyby za małe.',
    'value-out-of-range': 'Wymiar był poza zakresem, więc ustawiliśmy najbliższy możliwy.',
    'wall-mount': 'Regał wyższy niż 120 cm trzeba przymocować do ściany.',
  },
  drawing: {
    view: 'Widok',
    front: 'Przód',
    side: 'Bok',
    description: (view: string, width: string, height: string, depth: string, columns: number, shelves: number) =>
      `Rysunek regału, widok: ${view}. Szerokość ${width}, wysokość ${height}, głębokość ${depth}. Kolumny: ${columns}, półki w kolumnie: ${shelves}.`,
  },
  price: {
    title: 'Cena brutto',
    breakdown: 'Szczegóły',
    board: 'Płyta z zapasem na odpad',
    edges: 'Oklejanie krawędzi',
    assembly: 'Cięcie i montaż',
    back: 'Plecy HDF',
    fixedFee: 'Projekt i pakowanie',
    margin: 'Marża',
    net: 'Netto',
    vat: 'VAT 23%',
    demo: 'Ceny są przykładowe. To demo, a nie oferta.',
  },
  share: {
    copy: 'Kopiuj link',
    copied: 'Skopiowano',
    failed: 'Nie udało się skopiować. Link do tego regału jest w pasku adresu.',
  },
  pdf: {
    label: 'PDF',
    download: 'Pobierz PDF',
    preparing: 'Przygotowujemy PDF…',
    failed: 'Nie udało się przygotować PDF. Spróbuj ponownie.',
    openShelf: 'Otwórz ten regał w konfiguratorze',
    fileName: 'regal',
  },
}

export type Messages = typeof pl
