'use client'
import { useId } from 'react'
import { Icon } from '@/components/icons'
import type { AppLinks } from '@/lib/siteChromeModel'

/** Right half of the player's Pop out | Get app pill: a small popover card with the CCM app store links. */
export function GetApp({ apps }: { apps?: AppLinks }) {
  const id = useId()
  const stores = [
    ['App Store', apps?.ios],
    ['Google Play', apps?.android],
  ].filter((s): s is [string, string] => !!s[1])
  const tv = [
    ['Roku', apps?.roku],
    ['Fire TV', apps?.fireTv],
  ].filter((s): s is [string, string] => !!s[1])
  if (!stores.length && !tv.length) return null
  return (
    <>
      <button type="button" className="player__pill player__getapp" popoverTarget={id}>
        <Icon name="app" />
        Get app
      </button>
      <div id={id} popover="auto" className="getapp" role="dialog" aria-label="Get the Catholic Community Media app">
        <p className="getapp__title">Get the Catholic Community Media app</p>
        <p className="getapp__text">Wake Up! live and every episode, on your phone or TV.</p>
        <div className="getapp__stores">
          {stores.map(([label, href]) => (
            <a key={label} className="ui-btn ui-btn--primary" href={href} target="_blank" rel="noopener noreferrer">
              {label}
              <span className="visually-hidden"> (opens in new tab)</span>
            </a>
          ))}
        </div>
        {tv.length > 0 && (
          <p className="getapp__tv">
            On your TV:{' '}
            {tv.map(([label, href], i) => (
              <span key={label}>
                {i > 0 && ' · '}
                <a href={href} target="_blank" rel="noopener noreferrer">{label}<span className="visually-hidden"> (opens in new tab)</span></a>
              </span>
            ))}
          </p>
        )}
        <button type="button" className="getapp__close ui-btn ui-btn--ghost" popoverTarget={id} popoverTargetAction="hide">Close</button>
      </div>
    </>
  )
}
