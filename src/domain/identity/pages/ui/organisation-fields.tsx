import type { ReactNode } from 'react'

import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

import {
  MAX_ORGANISATION_ALIAS,
  ORGANISATION_FIELD_IDS,
  MAX_ORGANISATION_DESCRIPTION,
  MAX_ORGANISATION_DOMAIN,
  MAX_ORGANISATION_NAME,
  MAX_ORGANISATION_REDIRECT_URL,
  type OrganisationDraft,
  type OrganisationDraftErrors,
} from '../../adapters/organisation-draft'

type OrganisationFieldsProps = {
  draft: OrganisationDraft
  errors: OrganisationDraftErrors
  onName: (value: string) => void
  onAlias: (value: string) => void
  onChange: (patch: Partial<OrganisationDraft>) => void
  disabled?: boolean
}

type FieldFrameProps = {
  id: string
  label: string
  hint?: string
  error?: string
  children: (describedBy: string | undefined) => ReactNode
}

function FieldFrame({ id, label, hint, error, children }: FieldFrameProps) {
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

export function OrganisationFields({
  draft,
  errors,
  onName,
  onAlias,
  onChange,
  disabled,
}: OrganisationFieldsProps) {
  const ids = ORGANISATION_FIELD_IDS
  const enabledNote = 'organisation-enabled-note'
  return (
    <>
      <FieldFrame
        id={ids.name}
        label='Name'
        hint='Shown wherever the organisation is listed.'
        error={errors.name}
      >
        {(describedBy) => (
          <Input
            id={ids.name}
            value={draft.name}
            disabled={disabled}
            maxLength={MAX_ORGANISATION_NAME * 2}
            placeholder='Clinique Sud'
            autoComplete='off'
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onName(e.target.value)}
          />
        )}
      </FieldFrame>
      <FieldFrame
        id={ids.alias}
        label='Alias'
        hint='Stable identifier: lowercase letters, digits and hyphens.'
        error={errors.alias}
      >
        {(describedBy) => (
          <Input
            id={ids.alias}
            value={draft.alias}
            disabled={disabled}
            maxLength={MAX_ORGANISATION_ALIAS * 2}
            placeholder='clinique-sud'
            autoComplete='off'
            autoCapitalize='none'
            spellCheck={false}
            className='font-mono'
            aria-invalid={errors.alias ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onAlias(e.target.value)}
          />
        )}
      </FieldFrame>
      <FieldFrame
        id={ids.domain}
        label='Domain'
        hint='Optional. People signing up with this domain belong to the organisation.'
        error={errors.domain}
      >
        {(describedBy) => (
          <Input
            id={ids.domain}
            value={draft.domain}
            disabled={disabled}
            maxLength={MAX_ORGANISATION_DOMAIN * 2}
            placeholder='clinique-sud.fr'
            autoComplete='off'
            autoCapitalize='none'
            spellCheck={false}
            aria-invalid={errors.domain ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ domain: e.target.value })}
          />
        )}
      </FieldFrame>
      <FieldFrame
        id={ids.description}
        label='Description'
        hint={`Optional, up to ${MAX_ORGANISATION_DESCRIPTION} characters.`}
        error={errors.description}
      >
        {(describedBy) => (
          <Textarea
            id={ids.description}
            rows={3}
            value={draft.description}
            disabled={disabled}
            placeholder='Who this organisation is'
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        )}
      </FieldFrame>
      <FieldFrame
        id={ids.redirectUrl}
        label='Redirect URL'
        hint='Optional. Where members land after signing in.'
        error={errors.redirectUrl}
      >
        {(describedBy) => (
          <Input
            id={ids.redirectUrl}
            type='url'
            inputMode='url'
            value={draft.redirectUrl}
            disabled={disabled}
            maxLength={MAX_ORGANISATION_REDIRECT_URL * 2}
            placeholder='https://app.clinique-sud.fr/callback'
            autoComplete='off'
            autoCapitalize='none'
            spellCheck={false}
            aria-invalid={errors.redirectUrl ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ redirectUrl: e.target.value })}
          />
        )}
      </FieldFrame>
      <div className='mb-4 flex items-center gap-4 rounded-lg border border-border bg-background px-4 py-3'>
        <label htmlFor='organisation-enabled' className='flex-1 cursor-pointer'>
          Enabled
          <span id={enabledNote} className='block text-12-5 leading-5 text-subtle'>
            A disabled organisation stays listed but is not in use.
          </span>
        </label>
        <Switch
          id='organisation-enabled'
          checked={draft.enabled}
          disabled={disabled}
          aria-describedby={enabledNote}
          onCheckedChange={(enabled) => onChange({ enabled })}
        />
      </div>
    </>
  )
}
