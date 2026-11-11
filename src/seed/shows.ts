import { getPayload } from 'payload'
import config from '@payload-config'

const SHOWS = [
  {
    name: 'Wake Up!',
    slug: 'wake-up',
    visible: true,
    kind: 'local',
    onDemandSource: 'podbean',
    description: 'Catholic Community Media’s live weekday morning show. Recent episodes play right here; the full archive is on Podbean.',
    podcastRssUrl: 'https://feed.podbean.com/catholiccommunityradio/feed.xml',
    externalUrl: 'https://catholiccommunityradio.podbean.com/',
  },
  {
    name: 'Rosary with the Men of Hunt Correctional Center',
    slug: 'rosary-hunt',
    visible: true,
    kind: 'local',
    onDemandSource: 'lightcast',
    description: 'The men of Elaine Hunt Correctional Center in St. Gabriel pray the Holy Rosary, with Kolbe Prison Ministries.',
    lightcastVodId: '53412',
    mysteries: [
      { set: 'joyful', lightcastItemId: '843240' },
      { set: 'luminous', lightcastItemId: '843241' },
      { set: 'sorrowful', lightcastItemId: '843242' },
      { set: 'glorious', lightcastItemId: '843239' },
    ],
  },
  { name: 'Fr. Mark Beard Homilies', slug: 'homilies', visible: false, kind: 'local', onDemandSource: 'lightcast' },
  {
    name: 'Catholic Community Media on YouTube',
    slug: 'ccm-youtube',
    visible: false, // feeds the Watch page's recent videos; not a show page
    kind: 'local',
    onDemandSource: 'youtube',
    youtubePlaylistId: 'UUEVPi5wlU0mjK7GyXcrUs9A',
    externalUrl: 'https://www.youtube.com/channel/UCEVPi5wlU0mjK7GyXcrUs9A',
  },
  {
    name: 'Kresta in the Afternoon',
    slug: 'kresta-in-the-afternoon',
    kind: 'national',
    network: 'ave-maria',
    visible: true,
    onDemandSource: 'none',
    externalUrl: 'https://avemariaradio.net/',
  },
] as const

/**
 * E2E-only fixture (tests/e2e/shows.e2e.spec.ts expects a visible national show with a recent "The Antichrist"
 * episode). Created ONLY with SEED_E2E=1; the production seed never creates or modifies Called to Communion.
 * Dev/test DB: `SEED_E2E=1 npx payload run src/seed/shows.ts`.
 */
const E2E_SHOWS = [
  {
    name: 'Called to Communion',
    slug: 'called-to-communion',
    kind: 'national',
    visible: true,
    onDemandSource: 'none',
    ewtnSlug: 'called-to-communion',
    callIn: '833-288-EWTN (3986)',
    ewtnRecent: [{ title: 'The Antichrist', date: '2026-11-10' }],
  },
] as const

const payload = await getPayload({ config })
const toSeed = process.env.SEED_E2E === '1' ? [...SHOWS, ...E2E_SHOWS] : SHOWS
for (const show of toSeed) {
  const existing = await payload.find({ collection: 'shows', where: { slug: { equals: show.slug } }, limit: 1, depth: 0 })
  if (existing.docs[0]) await payload.update({ collection: 'shows', id: existing.docs[0].id, data: show as never })
  else await payload.create({ collection: 'shows', data: show as never })
}
console.log(`Shows seeded (${toSeed.length})`)
process.exit(0)
