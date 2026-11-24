export const ANNOUNCEMENT_ICONS = [
  { value: 'none', label: 'None' }, { value: 'info', label: 'Info' }, { value: 'alert', label: 'Alert' },
  { value: 'calendar', label: 'Calendar' }, { value: 'clock', label: 'Clock' }, { value: 'radio', label: 'Radio' },
  { value: 'watch', label: 'Watch' }, { value: 'mic', label: 'Mic' }, { value: 'heart', label: 'Heart' },
  { value: 'church', label: 'Church' }, { value: 'weather', label: 'Weather' }, { value: 'megaphone', label: 'Megaphone' },
  { value: 'bell', label: 'Bell' }, { value: 'phone', label: 'Phone' }, { value: 'celebrate', label: 'Celebrate' },
] as const
export type AnnouncementIcon = (typeof ANNOUNCEMENT_ICONS)[number]['value']
export const isAnnouncementIcon = (v: unknown): v is AnnouncementIcon => ANNOUNCEMENT_ICONS.some((i) => i.value === v)
