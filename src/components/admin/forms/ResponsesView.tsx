import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { getResponsesData } from '@/lib/forms/queries'
import { ScreenFrame } from '../screens/ScreenFrame'
import { FormPicker } from './FormPicker'
import { ResponsesTable } from './ResponsesTable'

const num = (v: unknown): number | null => {
  const n = Number(Array.isArray(v) ? v[0] : v)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** /admin/forms/responses: the spreadsheet replacing eCatholic's. Look (search, sort, side panel) or download .xlsx. */
export async function ResponsesView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const data = await getResponsesData(num(searchParams?.form))
  const open = num(searchParams?.open)
  return (
    <ScreenFrame wide title="Responses" hint="Everything people have sent through the forms. Search, sort, click a row to read it, or download it for Excel.">
      <div className="forms-admin">
        {data.formId == null || !data.sheet ? (
          <p className="forms-admin__empty">
            No forms yet. Create one in{' '}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin/collections/forms">Forms</a>.
          </p>
        ) : (
          <>
            <div className="forms-admin__head">
              <FormPicker forms={data.forms} formId={data.formId} />
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a className="forms-admin__btn forms-admin__btn--ghost" href={`/admin/collections/forms/${data.formId}`}>Edit this form</a>
            </div>
            {data.sheet.rows.length === 0 ? (
              <p className="forms-admin__empty">No responses yet.</p>
            ) : (
              <ResponsesTable key={data.formId} sheet={data.sheet} formId={data.formId} openId={open} />
            )}
          </>
        )}
      </div>
    </ScreenFrame>
  )
}
