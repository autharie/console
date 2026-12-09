import { useEffect, useId, useRef, type ReactNode } from 'react'

import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import {
  MAX_ROLE_DESCRIPTION,
  MAX_ROLE_NAME,
  setPermissions,
  togglePermission,
  type RoleDraft,
  type RoleDraftErrors,
} from '../../adapters/role-draft'
import { PERMISSION_GROUPS, isKnownPermission, type PermissionGroup } from '../../data/permissions'

type RoleFieldsProps = {
  draft: RoleDraft
  errors: RoleDraftErrors
  onChange: (patch: Partial<RoleDraft>) => void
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

export function RoleFields({ draft, errors, onChange, disabled }: RoleFieldsProps) {
  const base = useId()
  const mfaNote = `${base}-mfa-note`
  return (
    <>
      <FieldFrame
        id={`${base}-name`}
        label='Name'
        hint='Shown wherever the role is listed.'
        error={errors.name}
      >
        {(describedBy) => (
          <Input
            id={`${base}-name`}
            value={draft.name}
            disabled={disabled}
            maxLength={MAX_ROLE_NAME * 2}
            placeholder='pharmacist'
            autoComplete='off'
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        )}
      </FieldFrame>
      <FieldFrame
        id={`${base}-description`}
        label='Description'
        hint={`Optional, up to ${MAX_ROLE_DESCRIPTION} characters.`}
        error={errors.description}
      >
        {(describedBy) => (
          <Textarea
            id={`${base}-description`}
            rows={3}
            value={draft.description}
            disabled={disabled}
            placeholder='What this role lets someone do'
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={describedBy}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        )}
      </FieldFrame>
      <div className='mb-4 flex items-center gap-4 rounded-lg border border-border bg-background px-4 py-3'>
        <label htmlFor={`${base}-mfa`} className='flex-1 cursor-pointer'>
          Require MFA
          <span id={mfaNote} className='block text-12-5 leading-5 text-subtle'>
            Holders of this role must use a second factor.
          </span>
        </label>
        <Switch
          id={`${base}-mfa`}
          checked={draft.requireMfa}
          disabled={disabled}
          aria-describedby={mfaNote}
          onCheckedChange={(requireMfa) => onChange({ requireMfa })}
        />
      </div>
      <PermissionPicker
        value={draft.permissions}
        error={errors.permissions}
        disabled={disabled}
        onChange={(permissions) => onChange({ permissions })}
      />
    </>
  )
}

type PickerProps = {
  value: readonly string[]
  error?: string
  disabled?: boolean
  onChange: (value: string[]) => void
}

function PermissionPicker({ value, error, disabled, onChange }: PickerProps) {
  const base = useId()
  const noteId = `${base}-note`
  const unknown = value.filter((key) => !isKnownPermission(key))
  const groups: readonly PermissionGroup[] = unknown.length
    ? [
        ...PERMISSION_GROUPS,
        {
          key: 'other',
          label: 'Other permissions',
          permissions: unknown.map((key) => ({ key, label: key, description: '' })),
        },
      ]
    : PERMISSION_GROUPS
  return (
    <fieldset
      className='m-0 mb-4 grid min-w-0 gap-3 border-0 p-0'
      aria-describedby={error ? noteId : undefined}
    >
      <legend className='mb-1.5 flex w-full items-baseline justify-between gap-2 p-0 text-13 font-medium'>
        <span>Permissions</span>
        <span className='font-normal text-subtle' aria-live='polite'>
          {value.length} selected
        </span>
      </legend>
      {error ? (
        <span id={noteId} role='alert' className='text-12-5 leading-5 text-er'>
          {error}
        </span>
      ) : null}
      {groups.map((group) => (
        <PermissionGroupBox
          key={group.key}
          group={group}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      ))}
    </fieldset>
  )
}

type GroupProps = {
  group: PermissionGroup
  value: readonly string[]
  disabled?: boolean
  onChange: (value: string[]) => void
}

function PermissionGroupBox({ group, value, disabled, onChange }: GroupProps) {
  const base = useId()
  const master = useRef<HTMLInputElement>(null)
  const keys = group.permissions.map((permission) => permission.key)
  const granted = keys.filter((key) => value.includes(key)).length
  useEffect(() => {
    if (master.current) master.current.indeterminate = granted > 0 && granted < keys.length
  }, [granted, keys.length])
  return (
    <fieldset className='m-0 min-w-0 rounded-lg border border-border bg-background p-0'>
      <legend className='sr-only'>{group.label}</legend>
      <div className='flex items-center gap-2 border-b border-border px-3 py-2.5'>
        <Checkbox
          id={`${base}-all`}
          ref={master}
          checked={granted === keys.length}
          disabled={disabled}
          aria-label={`Select every ${group.label} permission`}
          onCheckedChange={(on) => onChange(setPermissions(value, keys, on))}
        />
        <span className='flex-1 text-13 font-medium'>{group.label}</span>
        <span className='text-12-5 text-subtle'>
          {granted}/{keys.length}
        </span>
      </div>
      <ul className='m-0 list-none p-0'>
        {group.permissions.map((permission) => {
          const id = `${base}-${permission.key}`
          return (
            <li key={permission.key} className='border-b border-border last:border-b-0'>
              <label
                htmlFor={id}
                className='flex cursor-pointer items-start gap-2 px-3 py-2.5 hover:bg-surface'
              >
                <Checkbox
                  id={id}
                  checked={value.includes(permission.key)}
                  disabled={disabled}
                  aria-describedby={permission.description ? `${id}-d` : undefined}
                  onCheckedChange={() => onChange(togglePermission(value, permission.key))}
                />
                <span className='min-w-0 flex-1 text-13'>
                  {permission.label}
                  {permission.description ? (
                    <span id={`${id}-d`} className='block text-12-5 leading-5 text-subtle'>
                      {permission.description}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
