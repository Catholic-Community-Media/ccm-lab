type Base = (value: any, options: any) => true | string | Promise<true | string>

export const validateSlotDays = (v: unknown) => (Array.isArray(v) && v.length > 0 ? true : 'Pick at least one day')
export const validateEndAfterStart = (v: unknown, sibling: { start?: string } = {}) =>
  v && v === sibling.start ? 'End must differ from start' : true

export const MAX_RANGE_DAYS = 62

/** Optional last day of a one-off run: not before the first day, and at most MAX_RANGE_DAYS long. */
export const validateEndDate = (v: unknown, sibling: { date?: unknown } = {}) => {
  if (!v || !sibling.date) return true
  const day = (d: unknown) => Date.parse(String(d).slice(0, 10))
  const days = (day(v) - day(sibling.date)) / 86_400_000
  if (days < 0) return 'Last day can’t be before the first day'
  return days < MAX_RANGE_DAYS ? true : `Keep a run to ${MAX_RANGE_DAYS} days or fewer`
}

/**
 * A custom `validate` replaces Payload's built-in select validator (required + option membership).
 * Run the built-in one first and only apply the extra rule when it passes.
 */
export const withBase = (base: Base, extra: (value: any, options: any) => true | string): Base => async (value, options) => {
  const r = await base(value, options)
  return r === true ? extra(value, options) : r
}

export const endRule = (v: unknown, o: any) => validateEndAfterStart(v, { start: o?.siblingData?.start })
export const daysRule = (v: unknown) => validateSlotDays(v)
