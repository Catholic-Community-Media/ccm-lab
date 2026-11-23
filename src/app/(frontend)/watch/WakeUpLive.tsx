'use client'
import { SectionHeader } from '@/components/ui'
import { useState } from 'react'
import { EmbedFacade } from '@/components/EmbedFacade'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import { useOnNow } from '@/lib/schedule/useOnNow'

export const LIGHTCAST_LIVE_SRC = 'https://www.lightcast.com/embed/player.php?id=53390&type=live'
const SRC = LIGHTCAST_LIVE_SRC

/** Spec §6b: while the schedule says Wake Up! video is live, load Lightcast's own live player directly; otherwise the facade. */
export function WakeUpLive() {
  const { current } = useOnNow('br')
  const onAir = !!current?.video
  // Sticky: once the live player has been shown, keep it mounted for the rest of the page view
  // so a schedule refresh (or a failed one) never tears down the broadcast mid-stream.
  const [shown, setShown] = useState(false)
  if (onAir && !shown) setShown(true)
  const live = onAir || shown
  return (
    <section aria-label="Wake Up! live" className="watch__section">
      <SectionHeader title="Wake Up! live" />
      {live ? (
        <>
          {onAir ? <p className="watch__onair">On the air now · until {formatChicagoTime(current!.end)}</p> : null}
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
