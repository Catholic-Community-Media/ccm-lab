export const EWTN_SHOWS_URL = 'https://www.ewtn.com/radio/shows'
export const ewtnShowUrl = (slug: string) => `${EWTN_SHOWS_URL}/${slug}`
export const validateEwtnSlug = (v: unknown) =>
  !v || /^[a-z0-9-]+$/.test(String(v)) ? true : 'Use the EWTN slug only, e.g. called-to-communion (the last part of ewtn.com/radio/shows/…)'
