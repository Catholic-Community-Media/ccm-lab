import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SITE_CHROME_TAG } from '@/lib/siteChromeTag'
import { HERO_DEFAULTS } from '@/lib/siteChromeModel'
import { simpleTextEditor } from '@/lib/richText/simpleEditor'

export const SiteSettings: GlobalConfig = {
  slug: 'siteSettings',
  label: 'Site settings',
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [
    { name: 'orgName', type: 'text', defaultValue: 'Catholic Community Media' },
    { name: 'legalName', type: 'text', defaultValue: 'Catholic Community Radio' },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'General',
          fields: [
            {
              type: 'collapsible',
              label: 'Listen and Watch buttons (header + phone menu)',
              fields: [
                { name: 'quickListenHref', label: 'Listen button link', type: 'text', defaultValue: '/listen' },
                { name: 'quickWatchHref', label: 'Watch button link', type: 'text', defaultValue: 'https://catholiccommunity-media.lightcast.com/' },
                {
                  // No longer read: Give is set in Menu & pages (the Give button). Hidden, not removed, to avoid a migration.
                  name: 'quickGiveHref', type: 'text', defaultValue: 'https://catholiccommunityradio.org/donate', admin: { hidden: true },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'CCM app store links (docs/apps/ccm-app.md)',
              admin: { initCollapsed: true },
              fields: [
                { name: 'appIosUrl', label: 'App Store (iPhone, iPad, Apple TV)', type: 'text' },
                { name: 'appAndroidUrl', label: 'Google Play', type: 'text' },
                { name: 'appRokuUrl', label: 'Roku', type: 'text' },
                { name: 'appFireTvUrl', label: 'Fire TV', type: 'text' },
              ],
            },
          ],
        },
        {
          label: 'Home page',
          description: 'The hero at the top of the home page. Leave a field blank to use the default wording. The picture on the right is the artwork of the show on air (set on the show; the CCM logo when it has none).',
          fields: [
            { name: 'heroKicker', label: 'Small heading', type: 'text', maxLength: 40, admin: { placeholder: HERO_DEFAULTS.kicker } },
            { name: 'heroHeadline', label: 'Headline', type: 'text', maxLength: 90, admin: { placeholder: HERO_DEFAULTS.headline } },
            { name: 'heroGiveNote', label: 'Line under "Give now"', type: 'text', maxLength: 60, admin: { placeholder: HERO_DEFAULTS.giveNote } },
          ],
        },
        {
          label: 'Footer',
          fields: [
            { name: 'footerBoardNote', type: 'ui', admin: { components: { Field: '/components/admin/FooterBoardNote#FooterBoardNote' } } },
            { name: 'footerMission', label: 'Mission statement', type: 'richText', editor: simpleTextEditor },
            { name: 'nonprofitNote', label: '501(c)(3) statement', type: 'richText', editor: simpleTextEditor },
            // Replaced by footerMission (Plan 17): no longer edited, read only until the mission is set. Kept so no column changes type.
            { name: 'footerNote', type: 'textarea', admin: { hidden: true } },
            {
              type: 'collapsible',
              label: 'Affiliate badge (footer, "On your radio")',
              fields: [
                {
                  name: 'affiliateBadge',
                  label: 'Badge image',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { description: 'Use the white transparent PNG; the footer is navy.' },
                },
                { name: 'affiliateHref', label: 'Badge link', type: 'text', defaultValue: 'https://www.ewtn.com/radio' },
              ],
            },
            {
              type: 'collapsible',
              label: 'Footer legal line',
              fields: [
                { name: 'ein', label: 'EIN', type: 'text' },
                {
                  name: 'fccPublicFiles',
                  label: 'FCC public files',
                  type: 'array',
                  maxRows: 6,
                  fields: [
                    { name: 'label', type: 'text', required: true, admin: { description: 'Call sign, e.g. WPYR' } },
                    { name: 'href', type: 'text', required: true },
                  ],
                },
                {
                  name: 'legalLinks',
                  label: 'Legal links',
                  type: 'array',
                  maxRows: 4,
                  fields: [
                    { name: 'label', type: 'text', required: true, admin: { description: 'e.g. Terms of Service' } },
                    { name: 'href', type: 'text', required: true },
                  ],
                },
              ],
            },
            {
              name: 'socials',
              type: 'array',
              fields: [
                { name: 'platform', type: 'select', required: true, options: ['facebook', 'instagram', 'x', 'youtube', 'email'] },
                { name: 'url', type: 'text', required: true },
              ],
            },
            { name: 'contactEmail', type: 'email' },
            { name: 'contactPhone', type: 'text' },
            { name: 'contactAddress', type: 'textarea' },
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [() => safeRevalidateTag(SITE_CHROME_TAG)] },
}
