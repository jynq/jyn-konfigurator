import { useTranslation } from '../i18n/context.ts'

const pl = {
  variants: { together: 'Pokój 3D', room: 'Pokój', studio: 'Studio 3D', sketch: 'Szkic' },
  previous: 'Poprzedni wariant',
  next: 'Następny wariant',
  tabs: { size: 'Wymiary', material: 'Materiał', layout: 'Układ', room: 'Pokój' },
  wall: 'Kolor ściany',
  walls: { petrol: 'Morski', rose: 'Różany', mustard: 'Musztardowy', chalk: 'Kredowy' },
  belongings: 'Rzeczy na półkach',
  explode: 'Rozłóż na części',
  assemble: 'Złóż regał',
  rotateHint: 'Przeciągnij, żeby obrócić',
  dragRuler: 'Przesuń miarkę',
  back: 'Plecy',
  stubNotice: 'W prototypie ten przycisk nie działa.',
  sceneDescription: 'Regał o wybranych wymiarach',
  loading: 'Wczytujemy model 3D…',
  noWebgl: 'Ta przeglądarka nie pokazuje grafiki 3D.',
  receipt: 'Rachunek',
}

const en: typeof pl = {
  variants: { together: '3D room', room: 'Room', studio: '3D studio', sketch: 'Sketch' },
  previous: 'Previous variant',
  next: 'Next variant',
  tabs: { size: 'Size', material: 'Material', layout: 'Layout', room: 'Room' },
  wall: 'Wall colour',
  walls: { petrol: 'Petrol', rose: 'Rose', mustard: 'Mustard', chalk: 'Chalk' },
  belongings: 'Things on the shelves',
  explode: 'Take it apart',
  assemble: 'Put it together',
  rotateHint: 'Drag to rotate',
  dragRuler: 'Slide the ruler',
  back: 'Back panel',
  stubNotice: 'This button does nothing in the prototype.',
  sceneDescription: 'Shelf in the chosen size',
  loading: 'Loading the 3D model…',
  noWebgl: 'This browser cannot show 3D graphics.',
  receipt: 'Receipt',
}

const prototypeTexts = { pl, en }

export function usePrototypeText() {
  return prototypeTexts[useTranslation().language]
}
