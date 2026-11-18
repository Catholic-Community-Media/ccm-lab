import { describe, expect, it } from 'vitest'
import { BLOCK_TYPES, STRING_PROPS } from '@/lib/blocks/schema'
import { validateLayout } from '@/lib/blocks/layout'

describe('PrayerIntentions module', () => {
  it('is a known block with a string heading', () => {
    expect(BLOCK_TYPES).toContain('PrayerIntentions')
    expect(STRING_PROPS.PrayerIntentions).toEqual(['heading'])
  })
  it('a layout with it validates', () => {
    const layout = { root: { props: {} }, zones: {}, content: [{ type: 'PrayerIntentions', props: { id: 'PrayerIntentions-1', heading: 'Ask for prayer', width: 'normal' } }] }
    expect(validateLayout(layout).ok).toBe(true)
  })
})
