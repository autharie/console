import { useState } from 'react'
import { PageMembers } from '@/domain/organisations/pages/ui/page-members'
import type { Invitation, Member } from '@/domain/organisations/members'
import { INVITATIONS, MEMBERS, ROLES } from '@/data/fixtures'
import { ORGANISATION_ID, OWNER_ID } from '@/data/ids'

const WEEK = 7 * 24 * 3_600_000

export function MembersPage() {
  const [members, setMembers] = useState(MEMBERS)
  const [invitations, setInvitations] = useState(INVITATIONS)
  const [link, setLink] = useState<string | null>(null)

  const rolesOf = (ids: string[]) => ROLES.filter((role) => ids.includes(role.id))

  const invite = (email: string, roleIds: string[]) => {
    const invitation: Invitation = {
      id: `inv_${invitations.length + 1}`,
      email,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + WEEK).toISOString(),
      organisation_id: ORGANISATION_ID,
      roles: rolesOf(roleIds),
    }
    setInvitations((all) => [...all, invitation])
    setLink(`${window.location.origin}/invitations/accept?token=mock-${invitation.id}`)
  }

  const setRoles = (member: Member, roleIds: string[]) =>
    setMembers((all) =>
      all.map((entry) => (entry.id === member.id ? { ...entry, roles: rolesOf(roleIds) } : entry))
    )

  return (
    <PageMembers
      members={members}
      invitations={invitations}
      roles={ROLES}
      ownerId={OWNER_ID}
      isLoading={false}
      isSaving={false}
      invitationLink={link}
      onInvite={invite}
      onInviteDialogClosed={() => setLink(null)}
      onRevoke={(invitation) =>
        setInvitations((all) => all.filter((entry) => entry.id !== invitation.id))
      }
      onRemove={(member) => setMembers((all) => all.filter((entry) => entry.id !== member.id))}
      onSetRoles={setRoles}
    />
  )
}
