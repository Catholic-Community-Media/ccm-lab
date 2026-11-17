/** A link is usable when it is a site path, https, mailto or tel; anything else (e.g. "give", javascript:) is dropped. */
export const safeHref = (h?: string): string | null => (h && /^(\/(?!\/)|https:\/\/|mailto:|tel:)/.test(h) ? h : null)
