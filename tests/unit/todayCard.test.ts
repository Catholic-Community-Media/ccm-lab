import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TodayCard } from '@/components/liturgy/TodayCard'
import type { DayInfo } from '@/lib/liturgy/types'

const day: DayInfo = { date: '2026-11-24', name: 'Saint Andrew Dung-Lac and Companions', rank: 'MEMORIAL', color: 'red', rankLabel: 'Memorial', season: 'ORDINARY_TIME', seasonLabel: 'Ordinary Time',
  optional: [], local: [], readings: [], readingsUrl: 'https://bible.usccb.org/bible/readings/112426.cfm', reflection: null }

describe('TodayCard', () => {
  const html = renderToStaticMarkup(createElement(TodayCard, { day }))
  it('puts eyebrow, name and meta inside one season-colored head', () => {
    expect(html).toMatch(/<div class="today-card__head">.*today-card__eyebrow.*litday__name.*litday__meta.*<\/div>/s)
  })
  it('shows the color as text, not a chip, and the name only once', () => {
    expect(html).not.toContain('litday__chip')
    expect(html).toContain('Red · Memorial · Ordinary Time')
    expect(html.match(/litday__name/g)).toHaveLength(1)
  })
})
