type Base = (value: any, options: any) => true | string | Promise<true | string>

export const validateSlotDays = (v: unknown) => (Array.isArray(v) && v.length > 0 ? true : 'Pick at least one day')
export const validateEndAfterStart = (v: unknown, sibling: { start?: string } = {}) =>
  v && v === sibling.start ? 'End must differ from start' : true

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
