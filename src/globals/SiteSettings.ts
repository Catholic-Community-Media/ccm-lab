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
      label: 'Quick actions (mobile menu + header)',
      fields: [
        { name: 'quickListenHref', type: 'text', defaultValue: '/listen' },
        { name: 'quickWatchHref', type: 'text', defaultValue: 'https://catholiccommunity-media.lightcast.com/' },
        { name: 'quickGiveHref', type: 'text', defaultValue: 'https://catholiccommunityradio.org/donate' },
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
    { name: 'footerNote', type: 'textarea' },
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
