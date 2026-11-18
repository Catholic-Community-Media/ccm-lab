import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'

// The /prayer page (spec §4). Safe to re-run: creates the page only if /prayer is free; adds the /ask-for-prayer alias if missing.
const COPY = [
  'We’ve got a Prayerforce ready to bring your prayers before Jesus in the Most Blessed Sacrament and lifted up by our staff at the start of each broadcast day.',
  'You can fill out the form and count on our prayers!',
]
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const block = (type: string, props: Record<string, unknown>) => ({ type, props: { id: `${type}-${randomUUID()}`, ...props } })

const payload = await getPayload({ config })
const base = { overrideAccess: true, depth: 0 } as const
const found = await payload.find({ collection: 'pages', where: { url: { equals: 'prayer' } }, limit: 1, ...base })
let page = found.docs[0] as { id: number; aliases?: { path: string }[] | null } | undefined
if (!page) {
  page = (await payload.create({ collection: 'pages', ...base, data: { kind: 'page', menuLabel: 'Ask for Prayer', name: 'Ask for Prayer', url: 'prayer', state: 'hidden', _status: 'published',
    layout: { root: { props: {} }, zones: {}, content: [block('Text', { text: COPY.map((p) => `<p>${esc(p)}</p>`).join(''), width: 'normal' }), block('PrayerIntentions', { heading: '', width: 'normal' })] } } as never })) as never
  console.log('created page: /prayer (Hidden — place it on Menu & pages)')
} else console.log('kept page: /prayer')
const aliases = page!.aliases ?? []
if (!aliases.some((a) => a.path === 'ask-for-prayer')) {
  try {
    await payload.update({ collection: 'pages', id: page!.id, ...base, data: { aliases: [...aliases, { path: 'ask-for-prayer' }] } as never })
  } catch (e) {
    console.error(`could not add alias /ask-for-prayer: ${e instanceof Error ? e.message : String(e)}`)
    process.exit(1)
  }
  console.log('added alias: /ask-for-prayer → /prayer')
}
process.exit(0)
