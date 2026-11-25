'use client'
import { useField } from '@payloadcms/ui'
import { ANNOUNCEMENT_ICON_COMPONENTS } from '@/components/announcement/icons'
import { ANNOUNCEMENT_ICONS, type AnnouncementIcon } from '@/lib/announcement/iconOptions'
import './icon-picker.css'

/** Announcement bar → Icon: the 15 choices as tiles showing the real icon (native radios, so arrow keys work). */
export function IconPickerField({ path }: { path: string }) {
  const { value, setValue } = useField<AnnouncementIcon>({ path })
  const current = value ?? 'none'
  return (
    <fieldset className="icon-pick">
      <legend className="icon-pick__legend">Icon</legend>
      <div className="icon-pick__grid">
        {ANNOUNCEMENT_ICONS.map(({ value: v, label }) => {
          const Icon = v === 'none' ? null : ANNOUNCEMENT_ICON_COMPONENTS[v]
          return (
            <label key={v} className="icon-pick__tile" data-checked={current === v ? 'true' : undefined}>
              <input type="radio" name={path} value={v} checked={current === v} onChange={() => setValue(v)} />
              {Icon ? <Icon className="icon-pick__svg" aria-hidden="true" focusable="false" /> : <span className="icon-pick__none" aria-hidden="true">–</span>}
              <span className="icon-pick__label">{label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
