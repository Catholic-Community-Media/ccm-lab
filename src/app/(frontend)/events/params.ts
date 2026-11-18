import type { Kind } from '@/lib/events/types'

export const kindParam = (v: string | undefined): Kind | null => (v === 'ccm' || v === 'community' ? v : null)
/** Absolute site address for feeds and calendar links (server only). */
export const siteUrl = () => process.env.SITE_URL || 'https://catholiccommunityradio.org'
