import {
  Box,
  DataTable,
  EmptyState,
  Icon,
  PageHeader,
  Pagination,
  SectionTitle,
} from '@/components/mockup'
import { Menu, type MenuEntry } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import type { Choice } from '../../lib/choices'
import type { Member } from '@/domain/shared/types'

import type { Invitation } from '../../types'
import { SelectInput } from './form-parts'
import { ListRow, ListRows, RowText } from './list-row'

type MembersViewProps = {
  members: ReadonlyArray<Member>
  total: number
  page: number
  pageSize: number
  invitations: ReadonlyArray<Invitation>
  roleChoices: ReadonlyArray<Choice>
  canInvite?: boolean
  canManageMembers?: boolean
  onInvite: () => void
  onRoleChange: (member: Member, role: string) => void
  menuFor: (member: Member) => ReadonlyArray<MenuEntry>
  onResend: (invitation: Invitation) => void
  onRevoke: (invitation: Invitation) => void
  onPageChange: (page: number) => void
}

const choicesFor = (member: Member, choices: ReadonlyArray<Choice>) =>
  choices.some((c) => c.value === member.role)
    ? choices
    : [...choices, { value: member.role, label: member.role }]

export function MembersView(props: MembersViewProps) {
  return (
    <>
      <PageHeader
        title='Members'
        description='People who can sign in to this organisation and what each role lets them do.'
        actions={
          <Button variant='pri' disabled={props.canInvite === false} onClick={props.onInvite}>
            <Icon name='plus' />
            Invite member
          </Button>
        }
      />
      <Box>
        <DataTable
          rows={[...props.members]}
          rowKey={(m) => m.email}
          columns={[
            {
              key: 'member',
              header: 'Member',
              cell: (m) => (
                <>
                  <span className='block font-medium'>{m.name}</span>
                  <span className='block text-[12.5px] text-subtle'>{m.email}</span>
                </>
              ),
            },
            {
              key: 'role',
              header: 'Role',
              cell: (m) => (
                <div className='w-[150px]'>
                  <SelectInput
                    label={`Role of ${m.name}`}
                    value={m.role}
                    choices={choicesFor(m, props.roleChoices)}
                    disabled={m.role === 'Owner' || props.canManageMembers === false}
                    onValueChange={(role) => props.onRoleChange(m, role)}
                  />
                </div>
              ),
            },
            {
              key: 'joined',
              header: 'Joined',
              hideOnMobile: true,
              cell: (m) => <span className='text-muted-foreground'>{m.since}</span>,
            },
            {
              key: 'actions',
              header: '',
              shrink: true,
              cell: (m) =>
                m.role === 'Owner' ? null : (
                  <Menu
                    items={props.menuFor(m)}
                    anchor={
                      <Button variant='ghost' size='sm-icon' aria-label='Actions'>
                        <Icon name='more' />
                      </Button>
                    }
                  />
                ),
            },
          ]}
          footer={
            <Pagination
              page={props.page}
              pageSize={props.pageSize}
              total={props.total}
              onPageChange={props.onPageChange}
            />
          }
        />
      </Box>
      <SectionTitle title='Pending invitations' description='Invitations expire after 7 days.' />
      <Box>
        {props.invitations.length ? (
          <ListRows>
            {props.invitations.map((v) => (
              <ListRow key={v.id}>
                <RowText name={v.email} sub={`${v.role} · sent ${v.sent}, expires ${v.expires}`} />
                <Button size='sm' variant='ghost' onClick={() => props.onResend(v)}>
                  Resend
                </Button>
                <Button
                  size='sm'
                  variant='ghost'
                  disabled={props.canInvite === false}
                  onClick={() => props.onRevoke(v)}
                >
                  Revoke
                </Button>
              </ListRow>
            ))}
          </ListRows>
        ) : (
          <EmptyState>No pending invitation.</EmptyState>
        )}
      </Box>
    </>
  )
}
