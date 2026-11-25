'use client'
import { useField } from '@payloadcms/ui'
import { SEASON_COLORS } from '@/lib/liturgy/colors'
import { ANNOUNCEMENT_TONES, type AnnouncementToneChoice } from '@/lib/announcement/toneOptions'
import './icon-picker.css'

/** The strip's own fills (brand tokens' hex values; admin CSS can't read public tokens). Today's color shows the five liturgical colors. */
const FILL: Record<Exclude<AnnouncementToneChoice, 'liturgical'>, { bg: string; ink: string }> = {
  info: { bg: '#3954a5', ink: '#ffffff' }, urgent: { bg: '#d13239', ink: '#ffffff' }, gold: { bg: '#ffbd00', ink: '#0b1220' },
  violet: { bg: SEASON_COLORS.violet.accent, ink: SEASON_COLORS.violet.on }, rose: { bg: SEASON_COLORS.rose.accent, ink: SEASON_COLORS.rose.on },
  green: { bg: SEASON_COLORS.green.accent, ink: SEASON_COLORS.green.on },
}
const CALENDAR = `linear-gradient(90deg, ${(['violet', 'rose', 'white', 'red', 'green'] as const).map((c, i) => `${SEASON_COLORS[c].accent} ${i * 20}% ${(i + 1) * 20}%`).join(', ')})`

/** Announcement bar → Style: one swatch per fill, showing the strip's real color (native radios, so arrow keys work). */
export function ToneSwatchField({ path }: { path: string }) {
  const { value, setValue } = useField<AnnouncementToneChoice>({ path })
  const current = value ?? 'info'
  return (
    <fieldset className="icon-pick icon-pick--tones">
      <legend className="icon-pick__legend">Style</legend>
      <div className="icon-pick__grid">
        {ANNOUNCEMENT_TONES.map(({ value: v, label }) => (
          <label key={v} className="icon-pick__tile" data-checked={current === v ? 'true' : undefined}>
            <input type="radio" name={path} value={v} checked={current === v} onChange={() => setValue(v)} />
            <span className="icon-pick__swatch" aria-hidden="true" style={v === 'liturgical' ? { background: CALENDAR } : { background: FILL[v].bg, color: FILL[v].ink }}>{v === 'liturgical' ? null : 'Aa'}</span>
            <span className="icon-pick__label">{label}</span>
          </label>
        ))}
      </div>
      <p className="icon-pick__hint">Violet, Rose and Green are liturgical colors; Gold also stands for feast-day white. Today’s liturgical color follows the Church calendar on its own.</p>
    </fieldset>
  )
}
