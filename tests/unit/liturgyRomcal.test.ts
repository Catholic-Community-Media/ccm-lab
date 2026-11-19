import { describe, expect, it } from 'vitest'
import { litDay, litDayIfLoaded, litRange, warmLiturgy } from '@/lib/liturgy/romcal'

describe('romcal US calendar', () => {
  it('known days', async () => {
    expect(await litDay('2026-11-20')).toMatchObject({ name: 'Friday of the thirty-third week of Ordinary Time', color: 'green', seasonLabel: 'Ordinary Time' })
    expect(await litDay('2026-12-08')).toMatchObject({ rankLabel: 'Solemnity', color: 'white', seasonLabel: 'Advent' })
    expect((await litDay('2026-12-08'))!.name).toMatch(/Immaculate Conception/)
    expect(await litDay('2026-12-13')).toMatchObject({ name: 'Third Sunday of Advent', color: 'rose' })
    expect(await litDay('2027-02-10')).toMatchObject({ name: 'Ash Wednesday', color: 'violet', seasonLabel: 'Lent' })
    expect((await litDay('2026-11-25'))!.optional[0].name).toMatch(/Catherine of Alexandria/)
  })
  it('ranges cross a year end (end exclusive)', async () => {
    const r = await litRange('2026-12-30', '2027-01-02')
    expect(r.map((d) => d.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01'])
    expect(r[2].name).toMatch(/Mary, the Holy Mother of God/)
  })
  it('sync lookup works once a year is warmed', async () => {
    await warmLiturgy([2028])
    expect(litDayIfLoaded('2028-12-25')!.name).toMatch(/Nativity/)
    expect(litDayIfLoaded('2031-01-01')).toBeNull()
  })
})
