import type { EmailStatus } from '@/lib/forms/types'

export const DISPLAY_CHOICES = [
  { value: 'initials', label: 'Display only my initials' },
  { value: 'first', label: 'Display first name only' },
  { value: 'firstLast', label: 'Display first name and last initial' },
  { value: 'anonymous', label: 'Anonymous' },
] as const
export type DisplayChoice = (typeof DISPLAY_CHOICES)[number]['value']
export const DEFAULT_DISPLAY: DisplayChoice = 'firstLast'
export const INTENTION_STATUSES = ['new', 'approved', 'hidden'] as const
export type IntentionStatus = (typeof INTENTION_STATUSES)[number]
export const LIMITS = { name: 60, intention: 2000 } as const
export const PRAYER_RECENT_TAG = 'prayer-recent'
export const RECENT_DAYS = 7
export const RECENT_MAX = 8
export const KEEP_DAYS = 90
export const LINK_MESSAGE = 'Please remove web addresses from your request.'
export const ANON_HINT = 'Your name won’t appear on the website. Our prayer team will still see your first name and last initial.'
export const KEEP_PRIVATE_LABEL = 'Don’t share my name with anyone — not even our prayer team.'
export const THANK_YOU = 'Thank you — we’ll pray for your intention.'

export type CleanIntention = { firstName: string; lastName: string; display: DisplayChoice; intention: string }
export type Intention = CleanIntention & {
  id: number; status: IntentionStatus; createdAt: string
  approvedBy?: number | { id: number } | null; approvedAt?: string | null
  emailSentTo?: string[] | null; emailStatus?: EmailStatus | null; emailError?: string | null; emailAttempts?: number | null
}
export type Recipient = { name?: string | null; email: string; eachNew?: boolean | null; daily?: boolean | null; paused?: boolean | null }
export type PrayerSettings = {
  pauseAll?: boolean | null; dailyOn?: boolean | null; dailyTime?: string | null
  dailyLastSentAt?: string | null; dailyLastResult?: string | null; recipients?: Recipient[] | null
}
