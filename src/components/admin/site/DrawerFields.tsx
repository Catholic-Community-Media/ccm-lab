'use client'
import Link from 'next/link'
import { useId } from 'react'
import type { RefKind } from '@/lib/site/menuTree'
import { LINK_STATES, PAGE_STATES } from '@/lib/site/states'
import type { Form } from './drawerForm'

const ROLES = ['admin', 'editor', 'events', 'volunteer']

function Field({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
    </div>
  )
}

export function DrawerFields({ kind, secure, form, set, editHref }: { kind: RefKind; secure: boolean; form: Form; set: (p: Partial<Form>) => void; editHref: string }) {
  const states = kind === 'page' ? PAGE_STATES : LINK_STATES
  const isLink = kind === 'link'
  return (
    <>
      <Field label={isLink ? 'Label' : 'Menu label'}>{(id) => <input id={id} value={isLink ? form.label : form.menuLabel} onChange={(e) => set(isLink ? { label: e.target.value } : { menuLabel: e.target.value })} />}</Field>
      {kind === 'page' ? <Field label="Page name">{(id) => <input id={id} value={form.name} onChange={(e) => set({ name: e.target.value })} />}</Field> : null}
      {kind === 'page' ? (
        <Field label="URL">{(id) => <span className="field__prefix">/<input id={id} value={form.url} onChange={(e) => set({ url: e.target.value })} /></span>}</Field>
      ) : null}
      {isLink ? <Field label="URL">{(id) => <input id={id} value={form.href} onChange={(e) => set({ href: e.target.value })} />}</Field> : null}
      {kind === 'system' ? <Field label="Address">{(id) => <input id={id} value={form.route} readOnly />}</Field> : null}
      <Field label="State">
        {(id) => (
          <select id={id} value={form.state} onChange={(e) => set({ state: e.target.value })}>
            {states.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        )}
      </Field>
      {isLink ? (
        <label className="check"><input type="checkbox" checked={form.newTab} onChange={(e) => set({ newTab: e.target.checked })} /> Open in a new tab</label>
      ) : (
        <>
          <Field label="Search description">{(id) => <textarea id={id} rows={3} maxLength={160} value={form.searchDescription} onChange={(e) => set({ searchDescription: e.target.value })} />}</Field>
          <Field label="Browser-tab title">{(id) => <input id={id} value={form.tabTitle} placeholder="Defaults to the page name" onChange={(e) => set({ tabTitle: e.target.value })} />}</Field>
          <fieldset className="field">
            <legend>Other addresses that go to this page</legend>
            {form.aliases.map((a, i) => (
              <div key={i} className="alias">
                <input aria-label={`Alias ${i + 1}`} value={a} placeholder="e.g. old-address" onChange={(e) => set({ aliases: form.aliases.map((x, j) => (j === i ? e.target.value : x)) })} />
                <button type="button" className="icon-btn" aria-label={`Remove alias ${i + 1}`} onClick={() => set({ aliases: form.aliases.filter((_, j) => j !== i) })}>✕</button>
              </div>
            ))}
            <button type="button" className="btn btn--ghost" onClick={() => set({ aliases: [...form.aliases, ''] })}>+ Add address</button>
          </fieldset>
        </>
      )}
      {secure ? (
        <fieldset className="field">
          <legend>Who can open it</legend>
          <Field label="Access">
            {(id) => (
              <select id={id} value={form.secureMode} onChange={(e) => set({ secureMode: e.target.value })}>
                <option value="staff">Staff sign-in</option>
                <option value="password">Shared password</option>
              </select>
            )}
          </Field>
          {form.secureMode === 'password' ? (
            <Field label="New shared password">{(id) => <input id={id} type="password" autoComplete="new-password" value={form.password} placeholder="Leave blank to keep the current one" onChange={(e) => set({ password: e.target.value })} />}</Field>
          ) : (
            <div className="roles">
              {ROLES.map((r) => (
                <label key={r} className="check">
                  <input type="checkbox" checked={form.secureRoles.includes(r)} onChange={(e) => set({ secureRoles: e.target.checked ? [...form.secureRoles, r] : form.secureRoles.filter((x) => x !== r) })} /> {r}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ) : null}
      {kind === 'page' ? <p className="hint">Banner image and page content: <Link href={editHref}>Edit full settings</Link>.</p> : null}
    </>
  )
}
