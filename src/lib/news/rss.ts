const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A small RSS 2.0 document: title, link, guid, date and a plain-text summary per item. */
export function rssXml(o: { site: string; title: string; path: string; description: string; items: { title: string; summary: string; path: string; publishedAt: string }[] }): string {
  const items = o.items.map((s) => {
    const url = `${o.site}${s.path}`
    return `<item><title>${esc(s.title)}</title><link>${esc(url)}</link><guid isPermaLink="true">${esc(url)}</guid><pubDate>${new Date(s.publishedAt).toUTCString()}</pubDate><description>${esc(s.summary)}</description></item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(o.title)}</title><link>${esc(o.site + o.path)}</link><description>${esc(o.description)}</description><language>en-us</language>${items.join('')}</channel></rss>\n`
}
