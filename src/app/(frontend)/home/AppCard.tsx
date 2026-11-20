import { Button } from '@/components/ui'

/** "Get the Catholic Community Media app" card (spec §6b): store links from Site settings; empty links are hidden. */
export function AppCard({ ios, android, roku, fireTv }: { ios?: string | null; android?: string | null; roku?: string | null; fireTv?: string | null }) {
  const tv = [
    ['Roku', roku],
    ['Fire TV', fireTv],
  ].filter((t): t is [string, string] => !!t[1])
  if (!ios && !android && !tv.length) return null
  return (
    <aside className="home-app" aria-labelledby="home-app-title">
      <p className="ui-kicker">Watch and listen anywhere</p>
      <h2 id="home-app-title">Get the Catholic Community Media app</h2>
      <p>Wake Up! live and every episode, on your phone.</p>
      <div className="cluster">
        {ios && <Button href={ios} variant="primary" external>App Store</Button>}
        {android && <Button href={android} variant="primary" external>Google Play</Button>}
      </div>
      {tv.length > 0 && (
        <p className="home-app__tv">
          Also on your TV:{' '}
          {tv.map(([label, href], i) => (
            <span key={label}>
              {i > 0 && ' · '}
              <a href={href} target="_blank" rel="noopener noreferrer">{label}<span className="visually-hidden"> (opens in new tab)</span></a>
            </span>
          ))}
        </p>
      )}
    </aside>
  )
}
