type Id = number | string

export type StaffSectionInput = { id: Id; name: string }
export type StaffInput = {
  id: Id
  name: string
  title?: string | null
  phone?: string | null
  email?: string | null
  photoUrl?: string | null
  section?: Id | { id: Id } | null
  visible?: boolean | null
}
export type StaffPerson = { id: Id; name: string; title?: string; phone?: string; tel?: string; email?: string; photoUrl?: string }
export type StaffSection = { id: Id; name: string; people: StaffPerson[] }

export const STAFF_TAG = 'staff'

/** "225.448.3754" -> tel:2254483754; undefined when there are no digits. */
export function telHref(phone: string): string | undefined {
  const digits = phone.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '')
  return /\d/.test(digits) ? `tel:${digits}` : undefined
}

const clean = (v: string | null | undefined) => (v ?? '').trim() || undefined
const sectionId = (s: StaffInput['section']) => (s && typeof s === 'object' ? s.id : s)

/** Sections in order, each with its shown people in order; hidden people and empty sections are left out. */
export function buildDirectory(sections: StaffSectionInput[], people: StaffInput[]): StaffSection[] {
  const bySection = new Map<string, StaffPerson[]>(sections.map((s) => [String(s.id), []]))
  for (const p of people) {
    const name = clean(p.name)
    const list = bySection.get(String(sectionId(p.section)))
    if (!p.visible || !name || !list) continue
    const person: StaffPerson = { id: p.id, name }
    const title = clean(p.title)
    const phone = clean(p.phone)
    const email = clean(p.email)
    const photoUrl = clean(p.photoUrl)
    if (title) person.title = title
    if (phone) {
      person.phone = phone
      const tel = telHref(phone)
      if (tel) person.tel = tel
    }
    if (email) person.email = email
    if (photoUrl) person.photoUrl = photoUrl
    list.push(person)
  }
  return sections.map((s) => ({ id: s.id, name: s.name, people: bySection.get(String(s.id)) ?? [] })).filter((s) => s.people.length > 0)
}
