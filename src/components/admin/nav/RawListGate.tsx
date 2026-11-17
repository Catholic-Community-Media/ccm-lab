'use client'
import { DefaultListView, useAuth } from '@payloadcms/ui'
import type { ListViewClientProps } from 'payload'
import { hasRole } from '@/access/roles'
import { TOOLS } from '@/lib/staff/tools'
import { fontVariables } from '@/styles/fonts'
import '../screens/screens.css'

const NAMES: Record<string, string> = { pages: 'pages', menuLinks: 'menu links', systemPages: 'system pages' }

/**
 * List view of Pages, Menu links and System pages. Admins get Payload's list; editors who open it by URL get a short notice
 * pointing to the tools that own these records. (A client component, so Payload passes it only the list's client props.)
 */
export function RawListGate(props: ListViewClientProps) {
  const { user } = useAuth()
  if (hasRole(user as never, 'admin')) return <DefaultListView {...props} />
  return (
    <div className={`cs cs--home ${fontVariables}`} style={{ padding: 24 }}>
      <h1 className="cs__title">Use Menu &amp; pages and the Page editor</h1>
      <p className="cs__lead">This is the raw list of {NAMES[props.collectionSlug] ?? 'records'}. Staff change pages with these tools instead:</p>
      <div className="cs__tiles">
        <a className="cs__tile cs__tile--main" href={TOOLS.menuPages.href}><span className="cs__tile-label">{TOOLS.menuPages.label}</span><span className="cs__tile-hint">{TOOLS.menuPages.hint}</span></a>
        <a className="cs__tile cs__tile--main" href={TOOLS.pagePicker.href}><span className="cs__tile-label">{TOOLS.pagePicker.label}</span><span className="cs__tile-hint">{TOOLS.pagePicker.hint}</span></a>
      </div>
    </div>
  )
}
