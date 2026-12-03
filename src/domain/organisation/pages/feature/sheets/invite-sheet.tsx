import { useState } from 'react'

import { useAddInvitations, useInvitations, useOrgMembers } from '@/api/organisation.api'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { SEATS } from '../../../data/org-fixtures'
import { FormTextarea, OptionCards } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '../use-sheet-param'

const ROLES = [
  { value: 'Admin', title: 'Admin', hint: 'All but ownership' },
  { value: 'Developer', title: 'Developer', hint: 'Deployments and identities' },
  { value: 'Billing', title: 'Billing', hint: 'Plan and invoices' },
  { value: 'Viewer', title: 'Viewer', hint: 'Read only' },
]

const EMAIL = /^\S+@\S+\.\S+$/

const parseEmails = (value: string) => value.split(/[\s,;]+/).filter(Boolean)

export function InviteSheet() {
  useClearSheetOnClose(sheetKey('invite'))
  const members = useOrgMembers().data ?? []
  const invitations = useInvitations().data ?? []
  const add = useAddInvitations()
  const [emails, setEmails] = useState('')
  const [role, setRole] = useState('Developer')
  const [error, setError] = useState<string>()

  const submit = () => {
    const list = parseEmails(emails)
    if (!list.length || list.some((e) => !EMAIL.test(e))) {
      setError('Enter one or more valid email addresses')
      toast('Check the highlighted fields')
      return
    }
    add.mutate(
      { emails: list, role },
      {
        onSuccess: () => {
          closeLayer()
          toast(`${list.length} invitation${list.length > 1 ? 's' : ''} sent`)
        },
      }
    )
  }

  return (
    <SheetFrame
      title='Invite members'
      footer={<SheetFooter confirmLabel='Send invitations' onConfirm={submit} />}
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
      <OptionCards label='Role' columns={2} options={ROLES} value={role} onValueChange={setRole} />
      <p className='m-0 text-[13px] text-subtle'>
        {members.length + invitations.length} of {SEATS} seats used. Invitations expire after 7
        days.
      </p>
    </SheetFrame>
  )
}
