export const validateSlotDays = (v: unknown) => (Array.isArray(v) && v.length > 0 ? true : 'Pick at least one day')
export const validateEndAfterStart = (v: unknown, sibling: { start?: string } = {}) =>
  v && v === sibling.start ? 'End must differ from start' : true
