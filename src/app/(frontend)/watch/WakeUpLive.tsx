'use client'
import { EmbedFacade } from '@/components/EmbedFacade'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import { useOnNow } from '@/lib/schedule/useOnNow'

const SRC = 'https://www.lightcast.com/embed/player.php?id=53390&type=live'

/** Spec §6b: while the schedule says Wake Up! video is live, load Lightcast's own live player directly; otherwise the facade. */
export function WakeUpLive() {
  const { current } = useOnNow('br')
  const live = !!current?.video
  return (
    <section aria-label="Wake Up! live" className="watch__section">
      <h2>Wake Up! live</h2>
      {live ? (
        <>
          <p className="watch__onair">On the air now · until {formatChicagoTime(current!.end)}</p>
          <div className="embed embed--video">
            <iframe src={SRC} title="Wake Up! live" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="eager" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </>
      ) : (
        <>
          <EmbedFacade src={SRC} title="Wake Up! live" label="Watch Wake Up! live" />
          <p className="watch__note">Live weekday mornings. When we&rsquo;re off the air, the player shows the latest broadcast.</p>
        </>
      )}
    </section>
  )
}
