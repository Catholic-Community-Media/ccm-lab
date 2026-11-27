// scripts/load-ewtn-artwork.ts — bulk-attaches downloaded EWTN show art to non-CCM shows that have no artwork yet.
// ART_DIR holds manifest.csv plus radio/wide and tv-simulcasts/wide (see ~/Projects/ccm-ewtn-artwork).
// Dry run by default (prints the match table); APPLY=1 uploads to Media and sets artwork + Artwork shape Wide.
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { normalizeTitle } from '@/lib/schedule/matchShow'

const dir = process.env.ART_DIR
if (!dir || !existsSync(join(dir, 'manifest.csv'))) throw new Error('Set ART_DIR to the folder with manifest.csv')
const apply = process.env.APPLY === '1'

const key = (s: string, cutWith = false) => {
  const n = normalizeTitle(s).replace(/\bfr\b/g, 'father')
  return (cutWith ? n.replace(/ with .*$/, '') : n).replace(/^ewtn /, '').replace(/ radio$/, '').replace(/ /g, '')
}
// "with <host>" is cut from EWTN titles only, so "Live with Passion!" doesn't collapse to "EWTN Live"
const artKeys = (x: { slug: string; title: string }) =>
  [x.slug.replace(/-/g, ' '), x.title].flatMap((t) => [key(t), key(t, true)])

type Art = { group: string; slug: string; title: string; file: string }
const art: Art[] = readFileSync(join(dir, 'manifest.csv'), 'utf8').trim().split('\n').slice(1).map((line) => {
  const [, group, slug, title] = line.match(/^([^,]*),([^,]*),"([^"]*)"/)!
  return { group, slug, title, file: join(dir, group === 'radio' ? 'radio' : 'tv-simulcasts', 'wide', `${slug}.jpg`) }
})

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'shows', limit: 1000, depth: 0, pagination: false })
const used = new Set<string>()
const rows: string[] = []
let attached = 0
const mediaFor = new Map<string, number>()

for (const show of docs as any[]) {
  if (show.producedBy === 'ccm') continue
  const names = [show.name, ...(show.aliases ?? []).map((a: any) => a?.alias)].filter(Boolean)
  const a = art.find((x) => show.ewtnSlug && x.slug === show.ewtnSlug)
    ?? art.find((x) => names.some((n: string) => artKeys(x).includes(key(n))))
  if (!a) { rows.push(`  no art     ${show.name}`); continue }
  used.add(a.slug)
  if (show.artwork) { rows.push(`  has art    ${show.name}  (EWTN: ${a.slug}, left alone)`); continue }
  rows.push(`${apply ? '  ATTACHED' : '  would add'}  ${show.name}  <- ${a.group}/${a.slug}`)
  if (!apply) continue
  if (!mediaFor.has(a.slug)) {
    const buf = readFileSync(a.file)
    const media: any = await payload.create({
      collection: 'media',
      data: { alt: `${a.title} show art` } as never,
      file: { data: buf, mimetype: 'image/jpeg', name: `ewtn-${a.slug}.jpg`, size: buf.length },
    })
    mediaFor.set(a.slug, media.id)
  }
  await payload.update({ collection: 'shows', id: show.id, data: { artwork: mediaFor.get(a.slug), artworkShape: 'wide' } as never })
  attached++
}

console.log(rows.sort().join('\n'))
const unused = art.filter((x) => !used.has(x.slug)).map((x) => x.slug)
if (unused.length) console.log(`\nArt with no matching show (${unused.length}): ${unused.join(', ')}`)
console.log(apply ? `\nAttached art to ${attached} shows.` : '\nDry run. Re-run with APPLY=1 to upload.')
process.exit(0)
