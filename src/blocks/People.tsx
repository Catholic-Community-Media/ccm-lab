import Image from 'next/image'
import type { StaffSection } from '@/lib/staff/directory'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import '@/app/(frontend)/staff/staff.css'

export function PeopleBlock({ sections, title, showHeadings = true, width, editing }: { sections?: StaffSection[]; title?: string; showHeadings?: boolean; width?: Width; editing?: boolean }) {
  if (!sections) return editing ? <Block width={width}><p className="blk-placeholder">Staff from the Staff directory appear here on the live page.</p></Block> : null
  return (
    <Block width={width} className="blk-people staff">
      {title ? <h2>{title}</h2> : null}
      {sections.map((s) => (
        <section key={s.id} aria-label={s.name}>
          {showHeadings ? <h3>{s.name}</h3> : null}
          <ul className="staff__list">
            {s.people.map((p) => (
              <li key={p.id} className="staff__person">
                {p.photoUrl ? <Image className="staff__photo" src={p.photoUrl} alt="" width={96} height={96} /> : <span className="staff__photo staff__photo--empty" aria-hidden="true" />}
                <div className="staff__text">
                  <p className="staff__name">{p.name}</p>
                  {p.title ? <p className="staff__title">{p.title}</p> : null}
                  {p.phone ? <p className="staff__contact">{p.tel ? <a href={p.tel}>{p.phone}</a> : p.phone}</p> : null}
                  {p.email ? <p className="staff__contact"><a href={`mailto:${p.email}`}>{p.email}</a></p> : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Block>
  )
}
