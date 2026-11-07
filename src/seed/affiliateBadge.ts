import { getPayload } from 'payload'
import config from '@payload-config'

// Links the EWTN Radio Affiliate badge (white transparent PNG, already in Media in production) into Site settings.
// For a database that lacks it (e.g. the Neon dev branch), set EWTN_BADGE_FILE to a local copy to upload it first.
const FILENAME = 'ewtn-radio-affiliate-logo-transparent-white.png'
const payload = await getPayload({ config })

let media = (await payload.find({ collection: 'media', where: { filename: { equals: FILENAME } }, limit: 1, depth: 0 })).docs[0]
if (!media && process.env.EWTN_BADGE_FILE) {
  media = await payload.create({
    collection: 'media',
    data: { alt: 'We are an EWTN Radio Affiliate' },
    filePath: process.env.EWTN_BADGE_FILE,
  })
}
if (!media) throw new Error(`No media named ${FILENAME}; upload it in Admin → Media (or set EWTN_BADGE_FILE).`)

await payload.updateGlobal({
  slug: 'siteSettings',
  data: { affiliateBadge: media.id, affiliateHref: 'https://www.ewtn.com/radio' },
})
console.log(`Affiliate badge set (media ${media.id})`)
process.exit(0)
