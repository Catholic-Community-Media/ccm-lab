import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { EVENT_WRITERS } from '@/lib/events/types'
import { ScreenFrame } from '../screens/ScreenFrame'
import { EventsCalendar } from './EventsCalendar'
import './events-admin.css'

/** /admin/events: the staff events calendar (FullCalendar, MIT). */
export async function EventsView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, ...EVENT_WRITERS)) redirect('/admin')
  return (
    <ScreenFrame wide title="Events" hint="Drag to move, drag the bottom edge to change the length, click to edit. Drafts are striped.">
      <div className="events-admin">
        <p className="ea-links">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/collections/events">All events (list)</a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/globals/eventSettings">Event submissions settings</a>
          <a href="/events" target="_blank" rel="noopener noreferrer">Public calendar</a>
        </p>
        <EventsCalendar />
      </div>
    </ScreenFrame>
  )
}
