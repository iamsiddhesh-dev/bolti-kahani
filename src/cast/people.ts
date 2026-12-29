/** The parts of a person that can have their own colour. The order matches the model files. */
export const SLOTS = [
  'skin', 'skinDark', 'hair', 'eye', 'white', 'top', 'trim', 'bottom', 'feet', 'cloth', 'clothTrim', 'wood',
] as const
export type Palette = Partial<Record<(typeof SLOTS)[number], string>>

export type Kind = 'boy' | 'elder' | 'kurta' | 'lungi' | 'sari' | 'salwar' | 'wolf'
export type Person = {
  kind: Kind
  colors: Palette
  height?: number
  width?: number
  head?: number
  /** Holds thin things, like the handle of an axe, so the hands close further than round a cup. */
  holdsThin?: boolean
}

export const BOY: Person = {
  kind: 'boy', height: 0.59, head: 2.12, width: 1.02, holdsThin: true,
  colors: {
    top: '#ffb21e', trim: '#d93a2b', bottom: '#2f6f9f', skin: '#c98a5c', skinDark: '#7a3426', feet: '#7a4527',
    cloth: '#ffffff',
  },
}

export const WOLF: Person = {
  kind: 'wolf', height: 0.46, width: 1,
  colors: { top: '#80736a', trim: '#d8c7ad', eye: '#ffcf3a', skinDark: '#1c1416' },
}

/** The same few models in different clothes, skin and sizes. */
export const VILLAGERS: Person[] = [
  {
    kind: 'elder', head: 1.36,
    colors: {
      top: '#fdf3df', trim: '#c9862b', bottom: '#fff8ea', clothTrim: '#c0392b', hair: '#f1ece4', skin: '#ad7049',
      white: '#fffaf0', feet: '#6b3c22',
    },
  },
  {
    kind: 'sari', height: 0.95, head: 1.38,
    colors: {
      cloth: '#d8266f', clothTrim: '#ffc63a', top: '#1c8f86', trim: '#ffc63a', bottom: '#d8266f', skin: '#bd7d52',
      feet: '#b03a2b',
    },
  },
  {
    kind: 'kurta', height: 1.02,
    colors: {
      top: '#2f7fb5', trim: '#ffd34d', cloth: '#f2541b', clothTrim: '#ffb21e', bottom: '#fff3df', skin: '#ab6f49',
    },
  },
  {
    kind: 'lungi', head: 1.36,
    colors: {
      top: '#f7e2b4', bottom: '#2c8a5c', clothTrim: '#fff3df', cloth: '#d93a2b', skin: '#a56a45', trim: '#e8cf9a',
    },
  },
  {
    kind: 'salwar', height: 0.94, head: 1.38,
    colors: {
      top: '#7b4bb0', trim: '#ffc63a', bottom: '#ffb7c9', cloth: '#ffc63a', clothTrim: '#d8266f', skin: '#b87a50',
    },
  },
  {
    kind: 'kurta', height: 0.98, width: 1.2,
    colors: {
      top: '#fdf3df', trim: '#d93a2b', cloth: '#d8266f', clothTrim: '#fff3df', bottom: '#e9d6ae', skin: '#a56a43',
    },
  },
  {
    kind: 'sari', height: 0.92, width: 1.16, head: 1.4,
    colors: {
      cloth: '#f07f13', clothTrim: '#2c8a5c', top: '#2c8a5c', bottom: '#f07f13', skin: '#a86c46', hair: '#5a4a4c',
    },
  },
  {
    kind: 'lungi', height: 1.03,
    colors: {
      top: '#4fa3c7', bottom: '#fff3df', clothTrim: '#d93a2b', cloth: '#ffb21e', skin: '#99623f', trim: '#ffffff',
    },
  },
]

/** Used for any part a person doesn't choose. */
export const PLAIN: Required<Palette> = {
  skin: '#b97a4e', skinDark: '#6e3426', hair: '#2a1a1c', eye: '#24161a', white: '#fffaf0', top: '#fff3df',
  trim: '#d93a2b', bottom: '#fff3df', feet: '#7a4527', cloth: '#ff8f1f', clothTrim: '#ffd34d', wood: '#9a6a3c',
}
