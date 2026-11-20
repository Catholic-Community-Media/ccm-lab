import { EmbedFacade } from '@/components/EmbedFacade'
import { SectionHeader } from '@/components/ui'
import { MYSTERY_DAYS, MYSTERY_LABEL, mysteriesFor, type MysterySet } from '@/lib/rosary'

const ORDER: MysterySet[] = ['joyful', 'luminous', 'sorrowful', 'glorious']

export function RosaryMysteries() {
  const today = mysteriesFor(new Date())
  return (
    <section className="rosary" aria-labelledby="mysteries-h">
      <SectionHeader id="mysteries-h" title="The Mysteries" />
      <ol className="mysteries">
        {ORDER.map((set) => (
          <li key={set} className={set === today ? 'mystery mystery--today' : 'mystery'} aria-current={set === today ? 'date' : undefined}>
            <span className="mystery__name">{MYSTERY_LABEL[set]}</span>
            <span className="mystery__days">{MYSTERY_DAYS[set]}</span>
            {set === today ? <span className="chip chip--today">Today</span> : null}
          </li>
        ))}
      </ol>
      <EmbedFacade
        src="https://www.lightcast.com/embed/player.php?id=53412&type=vod"
        title="Rosary with the Men of Hunt Correctional Center"
        label={`Play the Rosary — today: ${MYSTERY_LABEL[today]}`}
        aspect="audio"
      />
      <p className="muted">Choose today&rsquo;s mysteries in the player&rsquo;s list.</p>
    </section>
  )
}
