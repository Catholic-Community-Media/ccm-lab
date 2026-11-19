import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { NEWS_PUBLISHERS, NEWS_WRITERS } from '@/lib/news/types'
import { ScreenFrame } from '../screens/ScreenFrame'
import { WireList } from './WireList'
import './wire.css'

/** /admin/wire: every story coming in from the news feeds. Writers start CCM stories from it; editors and admins also pick the Top story, feature and hide. */
export async function WireView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, ...NEWS_WRITERS)) redirect('/admin')
  const publisher = hasRole(req.user as never, ...NEWS_PUBLISHERS)
  return (
    <ScreenFrame wide title="Wire" hint={publisher ? 'Everything from the news feeds, newest first. Pick a Top story, feature or hide stories, or write a CCM story from one.' : 'Everything from the news feeds, newest first. Write a CCM story from one.'}>
      <div className="wire">
        <p className="wire__links">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/collections/newsStories">News stories</a>
          <a href="/news" target="_blank" rel="noopener noreferrer">Public News page</a>
        </p>
        <WireList publisher={publisher} />
      </div>
    </ScreenFrame>
  )
}
