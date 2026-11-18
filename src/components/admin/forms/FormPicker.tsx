'use client'

/** Which form's responses to show: a plain select that navigates on change. */
export function FormPicker({ forms, formId }: { forms: { id: number; title: string; count: number }[]; formId: number }) {
  return (
    <label className="forms-admin__pick">
      <span>Form</span>
      <select value={formId} onChange={(e) => { window.location.assign(`/admin/forms/responses?form=${e.target.value}`) }}>
        {forms.map((f) => <option key={f.id} value={f.id}>{f.title} ({f.count})</option>)}
      </select>
    </label>
  )
}
