/** Style choices, in picker order. Violet, Rose and Green are liturgical colors; Gold also stands in for feast-day white; `liturgical` follows the calendar. */
export const ANNOUNCEMENT_TONES = [
  { value: 'info', label: 'Info' }, { value: 'urgent', label: 'Urgent' }, { value: 'gold', label: 'Gold' },
  { value: 'violet', label: 'Violet' }, { value: 'rose', label: 'Rose' }, { value: 'green', label: 'Green' },
  { value: 'liturgical', label: 'Today’s liturgical color' },
] as const
export type AnnouncementToneChoice = (typeof ANNOUNCEMENT_TONES)[number]['value']
export const isAnnouncementTone = (v: unknown): v is AnnouncementToneChoice => ANNOUNCEMENT_TONES.some((t) => t.value === v)
