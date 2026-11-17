import { randomUUID } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'

// The two launch forms and their pages (spec §7). Safe to re-run: forms upsert by title, pages are created only if their URL is free.
// Recipients start empty on purpose (addresses never go in the public repo); staff add them in the admin.
const lexical = (...paras: string[]) => ({ root: { type: 'root', version: 1, direction: null, format: '', indent: 0,
  children: paras.map((text) => ({ type: 'paragraph', version: 1, direction: null, format: '', indent: 0, textFormat: 0,
    children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] })) } })
const t = (name: string, label: string, required = false, blockType = 'text') => ({ blockType, name, label, required })

const FORMS = [
  { title: 'Underwriting inquiry', submitButtonLabel: 'Send', confirmationMessage: lexical('Thank you — we’ll be in touch soon.'), fields: [
    t('name', 'Name', true), t('business', 'Business / organization', true), t('email', 'Email', true, 'email'), t('phone', 'Phone'),
    { blockType: 'select', name: 'markets', label: 'Markets of interest', options: [{ label: 'Baton Rouge', value: 'Baton Rouge' }, { label: 'New Orleans', value: 'New Orleans' }, { label: 'Both', value: 'Both' }] },
    t('message', 'Message', true, 'textarea'),
  ] },
  { title: 'General inquiry', submitButtonLabel: 'Send', confirmationMessage: lexical('Thank you for reaching out — we’ll get back to you soon.'), fields: [
    t('name', 'Name', true), t('email', 'Email', true, 'email'), t('phone', 'Phone'), t('subject', 'Subject', true), t('message', 'Message', true, 'textarea'),
  ] },
]
const UNDERWRITING_COPY = [
  'Sponsorship of Catholic Community Media in any or all of our markets can let your patrons know that Catholic programming is important to you and to your business.',
  'Radios are turning even more to religious broadcasters who bring a positive message along with good content. Underwriting programming on Catholic Community Radio helps us to cover the costs of running a non-profit organization and it gives greater awareness of your product or service.',
  'If you’re interested in underwriting our programming just fill out the form here and we will be in touch with you soon!',
]

const payload = await getPayload({ config })
const base = { overrideAccess: true, depth: 0 } as const
const ids: Record<string, number> = {}
for (const f of FORMS) {
  const found = await payload.find({ collection: 'forms', where: { title: { equals: f.title } }, limit: 1, ...base })
  ids[f.title] = found.docs[0]?.id ?? (await payload.create({ collection: 'forms', data: f as never, ...base })).id
  console.log(`${found.docs[0] ? 'kept' : 'created'} form: ${f.title} (#${ids[f.title]})`)
}

const block = (type: string, props: Record<string, unknown>) => ({ type, props: { id: `${type}-${randomUUID()}`, ...props } })
const formBlock = (title: string) => block('Form', { form: { id: ids[title], title }, heading: '', width: 'normal' })
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const p = (s: string) => `<p>${esc(s)}</p>`

async function page(url: string, name: string, content: unknown[]) {
  const found = await payload.find({ collection: 'pages', where: { url: { equals: url } }, limit: 1, ...base })
  if (found.docs[0]) return console.log(`kept page: /${url}`)
  await payload.create({ collection: 'pages', ...base, data: { kind: 'page', menuLabel: name, name, url, state: 'hidden', _status: 'published',
    layout: { root: { props: {} }, content, zones: {} } } as never })
  console.log(`created page: /${url} (Hidden — place it on Menu & pages)`)
}

await page('underwriting', 'Underwriting', [block('Text', { text: UNDERWRITING_COPY.map(p).join(''), width: 'normal' }), formBlock('Underwriting inquiry')])

// A snapshot of Site settings at seed time; staff can edit this Text module afterwards.
const site = (await payload.findGlobal({ slug: 'siteSettings', ...base })) as { contactAddress?: string | null; contactPhone?: string | null; contactEmail?: string | null }
const contact = [
  site.contactAddress ? `<p>${esc(site.contactAddress).replace(/\r?\n/g, '<br>')}</p>` : '',
  site.contactPhone ? `<p>Phone: <a href="tel:${esc(site.contactPhone.replace(/[^\d+]/g, ''))}">${esc(site.contactPhone)}</a></p>` : '',
  site.contactEmail ? `<p>Email: <a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a></p>` : '',
].join('')
await page('contact', 'Contact Us', [...(contact ? [block('Text', { text: contact, width: 'normal' })] : []), formBlock('General inquiry')])
process.exit(0)
