import { useId, type ReactNode } from 'react'
import type { CustomField } from '@puckeditor/core'

/** Puck draws no label for custom fields, so every custom field renders its own (plus optional help text) with the admin tokens. */
export function FieldShell({ label, help, id, children }: { label?: string; help?: string; id?: string; children: (ids: { labelId: string; helpId?: string }) => ReactNode }) {
  const uid = useId()
  const labelId = `${id ?? uid}-label`
  const helpId = help ? `${id ?? uid}-help` : undefined
  return (
    <div className="pe-field">
      {label ? <div id={labelId} className="pe-field__label">{label}</div> : null}
      {children({ labelId, helpId })}
      {help ? <p id={helpId} className="pe-field__help">{help}</p> : null}
    </div>
  )
}

/** A plain text field with help text underneath (Puck's built-in text field has no help slot). */
export function textFieldWithHelp(label: string, help: string, placeholder?: string): CustomField<string | undefined> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, id, readOnly }) => (
      <FieldShell label={label} help={help} id={id}>
        {({ labelId, helpId }) => <input type="text" className="pe-field__input" aria-labelledby={labelId} aria-describedby={helpId} value={value ?? ''} placeholder={placeholder} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} />}
      </FieldShell>
    ),
  }
}

/** A radio group with help text underneath. */
export function radioFieldWithHelp<V extends string>(label: string, help: string, options: { label: string; value: V }[]): CustomField<V | undefined> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, id, readOnly, name }) => (
      <FieldShell label={label} help={help} id={id}>
        {({ labelId, helpId }) => (
          <div role="radiogroup" aria-labelledby={labelId} aria-describedby={helpId} className="pe-field__radios">
            {options.map((o) => (
              <label key={o.value} className="pe-field__radio">
                <input type="radio" name={`${id ?? name}-r`} value={o.value} checked={value === o.value} disabled={readOnly} onChange={() => onChange(o.value)} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        )}
      </FieldShell>
    ),
  }
}
