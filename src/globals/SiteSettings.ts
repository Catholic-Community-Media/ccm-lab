import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SITE_CHROME_TAG } from '@/lib/siteChromeModel'

export const SiteSettings: GlobalConfig = {
  slug: 'siteSettings',
  label: 'Site settings',
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [
    { name: 'orgName', type: 'text', defaultValue: 'Catholic Community Media' },
    { name: 'legalName', type: 'text', defaultValue: 'Catholic Community Radio' },
    {
      type: 'collapsible',
      label: 'Listen, Watch and Give buttons (header + phone menu)',
      fields: [
        { name: 'quickListenHref', label: 'Listen button link', type: 'text', defaultValue: '/listen' },
        { name: 'quickWatchHref', label: 'Watch button link', type: 'text', defaultValue: 'https://catholiccommunity-media.lightcast.com/' },
        {
          name: 'quickGiveHref', label: 'Give button link', type: 'text', defaultValue: 'https://catholiccommunityradio.org/donate',
          admin: { description: 'Where Give goes in one click, e.g. /donate. Other ways to give: tick "Show under the Give button" on a Menu & pages column.' },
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
    { name: 'footerNote', label: 'Footer note (mission statement)', type: 'textarea' },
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
  hooks: { afterChange: [() => safeRevalidateTag(SITE_CHROME_TAG)] },
}
