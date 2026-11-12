import type { Metadata } from 'next'
import { cookies, headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { canStaffSee, isUnlocked, unlockCookieName } from '@/lib/site/secure'
import { PageView } from '../../pages/PageView'
import { UnlockForm } from './UnlockForm'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ url: string }> }

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function SecurePage({ params }: Props) {
  let url: string
  try {
    url = decodeURIComponent((await params).url).toLowerCase()
  } catch {
    notFound()
  }
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const isStaff = canStaffSee(user as { role?: string } | null, ['admin', 'editor'])

  const res = await payload.find({
    collection: 'pages', draft: false, depth: 1, limit: 1, overrideAccess: true, showHiddenFields: true,
    where: { and: [{ url: { equals: url } }, { kind: { equals: 'secure' } }, { _status: { equals: 'published' } }, ...(isStaff ? [] : [{ state: { not_equals: 'off' } }])] },
  })
  const page = res.docs[0]
  if (!page) notFound()

  const secure = page.secure
  if (secure?.mode === 'password') {
    const hash = secure.passwordHash ?? ''
    const cookie = (await cookies()).get(unlockCookieName(page.id))?.value
    if (!isUnlocked(cookie, page.id, hash, process.env.PAYLOAD_SECRET ?? '')) return <UnlockForm id={page.id} name={page.name} />
  } else {
    const roles = (secure?.roles ?? []) as string[]
    if (!canStaffSee(user as { role?: string } | null, roles)) {
      return (
        <main className="page cms-page">
          <h1>Staff only</h1>
          <p>
            This page is for staff. Please <a href={`/admin/login?redirect=${encodeURIComponent('/secure/' + page.url)}`}>sign in</a> to view it.
          </p>
        </main>
      )
    }
  }
  return <PageView page={{ ...page, secure: { ...page.secure, passwordHash: undefined } }} />
}
