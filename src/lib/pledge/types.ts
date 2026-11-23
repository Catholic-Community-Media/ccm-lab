export const PLEDGE_TAG = 'pledge'
export const TIERS = ['none', '100', '365', '500', '1000'] as const
export type Tier = (typeof TIERS)[number]
export const TIER_LABEL: Record<Tier, string> = { none: 'No special mention', '100': '$100', '365': '$365', '500': '$500', '1000': '$1,000+' }
export const SHOUTOUT_STATUSES = ['new', 'approved', 'hidden'] as const
export type ShoutoutStatus = (typeof SHOUTOUT_STATUSES)[number]
export const LIMITS = { name: 40, place: 80, note: 200, shoutoutsPublic: 30 }
export const ANONYMOUS = 'Anonymous'
export const ANON_LABEL = 'Do not mention name on air: Anonymous'
export const NO_DRIVE = 'No pledge drive is running right now.'
export const SENT = 'Sent for approval ✓'
export const BAD_PASSCODE = 'That passcode isn’t right.'

/** Chicago wall-clock segment, "HH:MM" ("24:00" = midnight). */
export type Seg = { start: string; end: string }
/** Epoch-ms span. */
export type Span = { start: number; end: number }

export type Drive = {
  id: number; name: string
  startDate: string; endDate: string // YYYY-MM-DD
  goal: number; total: number; giftCount: number
  clubs: { id?: string; name: string; zeffyUrl: string | null; newMembers: number }[]
  zeffyUrl: string | null
  liveBlock: Seg
  dayOverrides: { date: string; segments: Seg[] }[]
  phoneBr: string | null; phoneNola: string | null
  thankYou: 'auto' | 'on' | 'off'; thankYouDays: number
  driveOverride: 'auto' | 'off'; driveOverrideAt: string | null; driveOverrideBy: string | null
  liveOverride: 'auto' | 'live' | 'off'; liveUntil: string | null; liveOverrideAt: string | null; liveOverrideBy: string | null
  numbersUpdatedAt: string | null; numbersUpdatedBy: string | null
}
export type Match = {
  id: number; drive: number; sponsor: string; amount: number; start: string; end: string // ISO instants
  override: 'auto' | 'on' | 'off'; overrideUntil: string | null; overrideAt: string | null; overrideBy: string | null
}
export type Shoutout = {
  id: number; drive: number; firstName: string; place: string; tier: Tier; club: string | null; note: string | null
  anonymous: boolean; status: ShoutoutStatus; approvedAt: string | null; createdAt: string
}

export type PledgeStateName = 'off' | 'live' | 'offAir' | 'ended'
export type PledgeStatus = { state: PledgeStateName; source: 'auto' | 'manual'; liveUntil: number | null }

/** /api/pledge — built only by toPublic. Never carries notes, exact amounts or Anonymous names. */
export type PledgePublic = {
  state: PledgeStateName
  source: 'auto' | 'manual'
  liveUntil: string | null
  next: { start: string; end: string; label: string } | null
  drive: {
    name: string; goal: number; total: number; giftCount: number
    clubs: { name: string; newMembers: number; joinUrl: string | null }[]
    zeffyPath: string | null
    phones: { br: string | null; nola: string | null }
  } | null
  match: { sponsor: string; amount: number; endsAt: string | null } | null
  shoutouts: { id: number; name: string; place: string; tier: Tier; club: string | null; at: string }[]
}
