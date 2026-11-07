export type MysterySet = 'joyful' | 'sorrowful' | 'glorious' | 'luminous'

// Index 0 = Sunday. Mon & Sat Joyful, Tue & Fri Sorrowful, Wed & Sun Glorious, Thu Luminous.
const BY_WEEKDAY: MysterySet[] = ['glorious', 'joyful', 'sorrowful', 'glorious', 'luminous', 'sorrowful', 'joyful']
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const MYSTERY_LABEL: Record<MysterySet, string> = {
  joyful: 'Joyful Mysteries',
  sorrowful: 'Sorrowful Mysteries',
  glorious: 'Glorious Mysteries',
  luminous: 'Luminous Mysteries',
}
export const MYSTERY_DAYS: Record<MysterySet, string> = {
  joyful: 'Monday & Saturday',
  sorrowful: 'Tuesday & Friday',
  glorious: 'Wednesday & Sunday',
  luminous: 'Thursday',
}

const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short' })
export function chicagoWeekday(d: Date): number {
  const i = DAY_NAMES.indexOf(fmt.format(d))
  return i === -1 ? d.getUTCDay() : i
}
export function mysteriesFor(d: Date): MysterySet {
  return BY_WEEKDAY[chicagoWeekday(d)]
}
