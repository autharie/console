import { useId, useState, type ReactNode } from 'react'

import { useEmailTemplateVariables } from '@/api/email-template.api'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { CodeKey, Muted } from '@/domain/identity/pages/ui/form'
import { messageOf } from '@/domain/identity/lib/errors'

import {
  EMAIL_TYPE_OPTIONS,
  MAX_TEMPLATE_NAME,
  isEmailType,
  type EmailType,
  type TemplateDraft,
  type TemplateDraftErrors,
} from '../../adapters/template'

type FrameProps = {
  id: string
  label: string
  hint?: string
  error?: string
  children: (describedBy: string | undefined) => ReactNode
}

export function FieldFrame({ id, label, hint, error, children }: FrameProps) {
  const noteId = `${id}-note`
  const note = error ?? hint
  return (
    <div className='mb-4 grid gap-1.5'>
      <label htmlFor={id} className='text-13 font-medium'>
        {label}
      </label>
      {children(note ? noteId : undefined)}
      {note ? (
        <span
          id={noteId}
          role={error ? 'alert' : undefined}
          className={error ? 'text-12-5 leading-5 text-er' : 'text-12-5 leading-5 text-subtle'}
        >
          {note}
        </span>
      ) : null}
    </div>
  )
}

export function VariablesPanel({ type }: { type: EmailType }) {
  const [open, setOpen] = useState(false)
  const variables = useEmailTemplateVariables(type, open)
  return (
    <details
      className='mb-4 rounded-lg border border-border bg-background px-4 py-3'
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className='cursor-pointer text-13 font-medium'>Variables for this type</summary>
      <div className='mt-3 flex flex-wrap gap-1.5' aria-live='polite'>
        {variables.isLoading ? <Muted>Asking the data plane…</Muted> : null}
        {variables.error ? <Muted>{messageOf(variables.error)}</Muted> : null}
        {variables.data?.length === 0 ? <Muted>This type has no variables.</Muted> : null}
        {variables.data?.map((name) => (
          <CodeKey key={name}>{name}</CodeKey>
        ))}
      </div>
    </details>
  )
}

type NewFieldsProps = {
  draft: TemplateDraft
  errors: TemplateDraftErrors
  onChange: (patch: Partial<TemplateDraft>) => void
  disabled?: boolean
}

export function NewTemplateFields({ draft, errors, onChange, disabled }: NewFieldsProps) {
  const base = useId()
  return (
    <>
      <FieldFrame id={`${base}-name`} label='Name' error={errors.name}>
        {(describedBy) => (
          <Input
            id={`${base}-name`}
            value={draft.name}
            disabled={disabled}
            maxLength={MAX_TEMPLATE_NAME * 2}
            placeholder='Password reset'
            autoComplete='off'
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        )}
      </FieldFrame>
      <FieldFrame id={`${base}-type`} label='Type' hint='Cannot be changed afterwards.'>
        {(describedBy) => (
          <Select
            value={draft.emailType}
            disabled={disabled}
            onValueChange={(value) => {
              if (isEmailType(value)) onChange({ emailType: value })
            }}
          >
            <SelectTrigger id={`${base}-type`} aria-describedby={describedBy}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EMAIL_TYPE_OPTIONS.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FieldFrame>
      <VariablesPanel type={draft.emailType} />
      <FieldFrame id={`${base}-mjml`} label='MJML' hint='At most 256 KiB.' error={errors.mjml}>
        {(describedBy) => (
          <Textarea
            id={`${base}-mjml`}
            rows={14}
            value={draft.mjml}
            disabled={disabled}
            spellCheck={false}
            placeholder='<mjml>…</mjml>'
            aria-invalid={errors.mjml ? true : undefined}
            aria-describedby={describedBy}
            className='font-mono text-12-5'
            onChange={(e) => onChange({ mjml: e.target.value })}
          />
        )}
      </FieldFrame>
    </>
  )
}
