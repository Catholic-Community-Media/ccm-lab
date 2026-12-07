import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'

// Content the eCatholic site had and the lab lacked (crawl 2026-12-07, ~/Projects/ccm-ecatholic-archive):
//   - App support form + /app-support page (eCatholic /app had a support form).
//   - /resources page: printable PDFs (bulletin inserts, ambassador infographic, apostolate prayer). Only when
//     RESOURCES_DIR points at a folder holding the PDFs; they're uploaded to Media.
// Safe to re-run: the form upserts by title; pages are created only if their URL is free, as Hidden (place them on the
// site board: Resources under Ambassador). Recipients are copied from "General inquiry" (no addresses in the repo).
const payload = await getPayload({ config })
const base = { overrideAccess: true, depth: 0 } as const

const lexical = (text: string) => ({ root: { type: 'root', version: 1, direction: null, format: '', indent: 0,
  children: [{ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0,
    children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }] } })
const block = (type: string, props: Record<string, unknown>) => ({ type, props: { id: `${type}-${randomUUID()}`, ...props } })
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const p = (s: string) => `<p>${esc(s)}</p>`

async function page(url: string, name: string, content: unknown[]) {
  const found = await payload.find({ collection: 'pages', where: { url: { equals: url } }, limit: 1, ...base })
  if (found.docs[0]) return console.log(`kept page: /${url}`)
  await payload.create({ collection: 'pages', ...base, data: { kind: 'page', menuLabel: name, name, url, state: 'hidden', _status: 'published',
    layout: { root: { props: {} }, content, zones: {} } } as never })
  console.log(`created page: /${url} (Hidden — place it on Menu & pages)`)
}

// App support
const TITLE = 'App support'
const general = (await payload.find({ collection: 'forms', where: { title: { equals: 'General inquiry' } }, limit: 1, ...base })).docs[0] as
  { recipients?: { email: string }[] | null } | undefined
let form = (await payload.find({ collection: 'forms', where: { title: { equals: TITLE } }, limit: 1, ...base })).docs[0]
if (!form) {
  const t = (name: string, label: string, required = false, blockType = 'text') => ({ blockType, name, label, required })
  const device = ['iPhone or iPad', 'Android phone or tablet', 'Roku', 'Amazon Fire TV', 'Other'].map((v) => ({ label: v, value: v }))
  form = await payload.create({ collection: 'forms', ...base, data: {
    title: TITLE, submitButtonLabel: 'Send',
    confirmationMessage: lexical('Thank you — we’ve got your report and will look into it.'),
    fields: [
      t('name', 'Name', true), t('email', 'Email', true, 'email'),
      { blockType: 'select', name: 'device', label: 'Device', required: true, options: device },
      t('appVersion', 'App version (if you know it)'),
      t('problem', 'What happened?', true, 'textarea'),
    ],
    recipients: (general?.recipients ?? []).map(({ email }) => ({ email })),
  } as never })
  console.log(`created form: ${TITLE} (#${form.id})${general?.recipients?.length ? ', recipients copied from General inquiry' : ' — add recipients in the admin'}`)
} else console.log(`kept form: ${TITLE} (#${form.id})`)

await page('app-support', 'App Support', [
  block('Text', { text: p('Having trouble with the Catholic Community Media app on your phone, tablet or TV? Tell us what happened and which device you use, and we’ll look into it.'), width: 'normal' }),
  block('Form', { form: { id: form.id, title: TITLE }, heading: '', width: 'normal' }),
])

// Resources (printables)
const DOCS: [file: string, label: string][] = [
  ['Bulletin Insert 8.5 x 11.pdf', 'Bulletin insert, full page (8.5 × 11 in)'],
  ['Bulletin Insert 8.5 x 5.5.pdf', 'Bulletin insert, half page (8.5 × 5.5 in)'],
  ['Bulletin Insert 4.25 x 5.5.pdf', 'Bulletin insert, quarter page (4.25 × 5.5 in)'],
  ['Ambassador Info-1.pdf', 'Ambassador infographic'],
  ['ApostolatePrayer-CatholicCommunityRadio.pdf', 'Apostolate Prayer (printable)'],
]
const dir = process.env.RESOURCES_DIR
if (!dir) {
  console.log('skipped /resources: set RESOURCES_DIR to the folder with the eCatholic PDFs')
} else {
  const items = []
  for (const [file, label] of DOCS) {
    const path = join(dir, file)
    if (!existsSync(path)) { console.log(`missing ${path}; left out`); continue }
    const doc = (await payload.find({ collection: 'media', where: { filename: { equals: file } }, limit: 1, ...base })).docs[0]
      ?? (await payload.create({ collection: 'media', ...base, data: { alt: label }, filePath: path }))
    items.push({ file: { id: doc.id, url: doc.url, alt: doc.alt, filename: doc.filename, mimeType: doc.mimeType }, label })
  }
  await page('resources', 'Resources', [
    block('Text', { text: p('Free Catholic Community Media materials for your parish bulletin, ministry table or church lobby. Download and print as many as you like.'), width: 'normal' }),
    block('Documents', { title: 'Printables', items, width: 'normal' }),
  ])
}
process.exit(0)
