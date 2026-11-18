// Schemes and www. (as Plan 3's countLinks), plus bare domains: name.tld for common spam TLDs, or any name.xx…/ followed by a slash.
const SCHEME = /\bhttps?:\/\/|\bwww\./i
const TLDS = 'com|org|net|info|biz|io|co|us|ru|cn|xyz|top|site|online|shop|app|link|me|ly|gg'
const BARE = new RegExp(`\\b[a-z0-9-]{2,}\\.(?:${TLDS})\\b`, 'i')
const SLASHED = /\b[a-z0-9-]{2,}\.[a-z]{2,6}\//i

export const hasLink = (text: string): boolean => SCHEME.test(text) || BARE.test(text) || SLASHED.test(text)
