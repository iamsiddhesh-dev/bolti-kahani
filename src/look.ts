/** The colour of every kind of surface. Shapes ask for a role, never for a colour. */
export const colors = {
  grass: '#a3b24e', grassDry: '#c9bd62', grassDeep: '#7a9c4c',
  dirt: '#e0ad7c', dirtDark: '#c68f66', sand: '#d9b680', rock: '#a08573', water: '#e6b487',
  wallMud: '#d08a52', wallLime: '#f9dfb8', wallPink: '#e08a76', wallBlue: '#4f8fbf', wallYellow: '#e9b44c',
  geru: '#9c3d28', motif: '#fff4dc',
  tile: '#c4532f', tileDark: '#9d3d25', thatch: '#c9a04e',
  wood: '#7a4a2b', woodLight: '#a9703f', doorBlue: '#1f6f8b', doorGreen: '#2f7d55', doorRed: '#a8322d',
  dark: '#33222a',
  trunk: '#6d4b35', bark: '#8a6a4c', leaf: '#7da24a', leafWarm: '#c4b04e', leafDeep: '#4f8a58', palm: '#8fae52',
  marigold: '#ff9d1c', mustard: '#f7cf2e',
  pinkCloth: '#e2407c', tealCloth: '#1ba39c', redCloth: '#d93a2b', whiteCloth: '#fff3df',
  lotus: '#ef6f9f', cutWood: '#ecc48a', oldIron: '#6f6a68', rust: '#9a5a38',
  clay: '#b8583a', hay: '#e0b54a', stone: '#b9ab98', iron: '#4c6f74',
  hillNear: '#b98a72', hillMiddle: '#d3a184', hillFar: '#edbd97', cloud: '#fff0da',
}
export type Role = keyof typeof colors

/** Morning gold: a low warm sun, long shadows and haze over the hills. */
export const light = {
  sun: { direction: [-0.62, 0.42, -0.62] as const, color: '#ffdcae', power: 3 },
  sky: { top: '#5f9fc4', middle: '#f7c98f', low: '#ffdfa6', glow: '#fff2c4' },
  haze: { color: '#eebd92', nearSun: '#ffdb9a', from: 34, to: 185 },
  ambient: { above: '#cfd0f5', below: '#c98f7c', power: 2 },
  fill: { color: '#ffd9c0', power: 1.15 },
  rim: { color: '#ffd27a', power: 0.9 },
  shadow: '#5a2f4a',
  cloudShade: 0.12,
}

/** Before the very first tap. */
export const evening = {
  sky: { top: '#2b2f63', middle: '#8a5a86', low: '#e79a78', glow: '#ffc48a' },
  haze: '#9b6f80',
  /** How bright the picture is. By day it is 1. */
  exposure: 0.5,
}
