import { useState } from 'react'

import {
  useAddInvitations,
  useCustomRoles,
  useInvitations,
  useOrgMembers,
} from '@/api/organisation.api'
import { useOrganisation } from '@/api/shared.api'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { FormTextarea, OptionCards } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { toastError } from '../toast-error'
import { useOrgId } from '../use-org-id'

const EMAIL = /^\S+@\S+\.\S+$/

const NO_ROLE = 'none'

const parseEmails = (value: string) => value.split(/[\s,;]+/).filter(Boolean)

export function InviteSheet() {
  useClearSheetOnClose(sheetKey('invite'))
  const orgId = useOrgId()
  const members = useOrgMembers(orgId).data ?? []
  const invitations = useInvitations(orgId).data ?? []
  const roles = useCustomRoles(orgId).data ?? []
  const maxUsers = useOrganisation(orgId).data?.maxUsers
  const add = useAddInvitations()
  const [emails, setEmails] = useState('')
  const [role, setRole] = useState(NO_ROLE)
  const [error, setError] = useState<string>()
  const options = [
    ...roles.map((r) => ({
      value: r.id,
      title: r.name,
      hint: r.permissions.length ? r.permissions.join(', ') : 'No permission',
    })),
    { value: NO_ROLE, title: 'No role', hint: 'Can sign in, sees nothing yet' },
  ]
  const selected = options.some((o) => o.value === role) ? role : NO_ROLE

  const submit = () => {
    if (add.isPending) return
    const list = parseEmails(emails)
    if (!list.length || list.some((e) => !EMAIL.test(e))) {
      setError('Enter one or more valid email addresses')
      toast('Check the highlighted fields')
      return
    }
    add.mutate(
      { orgId, emails: list, roleId: selected === NO_ROLE ? undefined : selected },
      {
        onSuccess: ({ sent, failed }) => {
          if (sent.length) toast(`${sent.length} invitation${sent.length > 1 ? 's' : ''} sent`)
          if (!failed.length) {
            closeLayer()
            return
          }
          setEmails(failed.map((f) => f.email).join(', '))
          const message = `Not sent: ${failed.map((f) => `${f.email} (${f.message})`).join(', ')}`
          setError(message)
          toastError(new Error(message))
        },
        onError: toastError,
      }
    )
  }

  return (
    <SheetFrame
      title='Invite members'
      footer={
        <SheetFooter confirmLabel='Send invitations' pending={add.isPending} onConfirm={submit} />
      }
    >
      <FormTextarea
        label='Email addresses'
        value={emails}
        placeholder='lea@acme-sante.fr, tom@acme-sante.fr'
        hint='Separate addresses with commas or new lines.'
        error={error}
        onValueChange={(v) => {
          setEmails(v)
          setError(undefined)
        }}
      />
      <OptionCards
        label='Role'
        columns={2}
        options={options}
        value={selected}
        onValueChange={setRole}
      />
      <p className='m-0 text-[13px] text-subtle'>
        {members.length + invitations.length} of {maxUsers ?? '…'} seats used. Invitations expire
        after 7 days.
      </p>
    </SheetFrame>
  )
}
