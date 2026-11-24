export const SHAPE_KEYS = ['wide', 'social', 'square', 'portrait', 'vertical'] as const
export type ShapeKey = (typeof SHAPE_KEYS)[number]
export const SHAPES: Record<ShapeKey, { label: string; rw: number; rh: number; w: number; h: number; always: boolean; defaultOn: boolean }> = {
  wide: { label: 'Wide', rw: 16, rh: 9, w: 1600, h: 900, always: true, defaultOn: true },
  social: { label: 'Social', rw: 1200, rh: 630, w: 1200, h: 630, always: false, defaultOn: true },
  square: { label: 'Square', rw: 1, rh: 1, w: 1080, h: 1080, always: false, defaultOn: false },
  portrait: { label: 'Portrait', rw: 4, rh: 5, w: 1080, h: 1350, always: false, defaultOn: false },
  vertical: { label: 'Vertical', rw: 9, rh: 16, w: 1080, h: 1920, always: false, defaultOn: false },
}
export const SPOTS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const
export type Spot = (typeof SPOTS)[number]
/** Fractions 0–1 of the original photo, so a crop survives a larger replacement file. */
export type Crop = { x: number; y: number; w: number; h: number }
export type ShapeGraphics = {
  tag: { id: string | null; spot: Spot }
  credit: { presetId: string | null; text: string | null; spot: Spot }
  logo: { on: boolean; spot: Spot }
}
export type ShapeSettings = { on: boolean; crop: Crop; graphics: ShapeGraphics }
export type PhotoShapes = Record<ShapeKey, ShapeSettings>
export type TagColor = 'red' | 'navy' | 'gold' | 'blue'
export const TAG_COLORS: Record<TagColor, { fill: string; ink: string }> = {
  red: { fill: '#d13239', ink: '#ffffff' }, navy: { fill: '#3954a5', ink: '#ffffff' },
  gold: { fill: '#ffbd00', ink: '#0b1220' }, blue: { fill: '#299cd9', ink: '#0b1220' },
}
/** House style, as fractions of the output's short side (spec §5). */
export const HOUSE = { margin: 0.04, tagH: 0.07, creditPx: 0.032, logoH: 0.12, creditMaxW: 0.7 }
export const LIMITS = { credit: 60, tag: 16, caption: 200 }
