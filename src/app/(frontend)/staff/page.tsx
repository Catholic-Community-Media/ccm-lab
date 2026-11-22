import Image from 'next/image'
import { getStaffDirectory } from '@/lib/staff/queries'
import './staff.css'
import { Container, PageHero } from '@/components/ui'

export const metadata = { title: 'Our Staff — Catholic Community Media' }

export default async function StaffPage() {
  const { heading, sections } = await getStaffDirectory()
  return (
    <main className="staff">
      <PageHero kicker="About us" title={heading} />
      <Container>
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`staff-section-${s.id}`}>
          <h2 id={`staff-section-${s.id}`}>{s.name}</h2>
          <ul className="staff__list">
            {s.people.map((p) => (
              <li key={p.id} className="staff__person">
                {p.photoUrl ? (
                  <Image className="staff__photo" src={p.photoUrl} alt="" width={96} height={96} />
                ) : (
                  <span className="staff__photo staff__photo--empty" aria-hidden="true" />
                )}
                <div className="staff__text">
                  <h3 className="staff__name">{p.name}</h3>
                  {p.title ? <p className="staff__title">{p.title}</p> : null}
                  {p.phone ? <p className="staff__contact">{p.tel ? <a href={p.tel}>{p.phone}</a> : p.phone}</p> : null}
                  {p.email ? (
                    <p className="staff__contact">
                      <a href={`mailto:${p.email}`}>
                        {/* Let long addresses wrap after the @ rather than mid-word on phones. */}
                        {p.email.split('@')[0]}@<wbr />
                        {p.email.split('@').slice(1).join('@')}
                      </a>
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      </Container>
    </main>
  )
}
