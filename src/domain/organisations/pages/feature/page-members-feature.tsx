import { useState } from 'react'
import {
  useGetInvitations,
  useGetMembers,
  useGetRoles,
  useInviteMember,
  useRemoveMember,
  useRevokeInvitation,
  useSetMemberRoles,
} from '@/api/organisation.api'
import { OWNER_ID } from '@/data/ids'
import { PageMembers } from '../ui/page-members'

export default function PageMembersFeature() {
  const members = useGetMembers()
  const invitations = useGetInvitations()
  const roles = useGetRoles()
  const invite = useInviteMember()
  const revoke = useRevokeInvitation()
  const remove = useRemoveMember()
  const setRoles = useSetMemberRoles()
  const [link, setLink] = useState<string | null>(null)

  return (
    <PageMembers
      members={members.data ?? []}
      invitations={invitations.data ?? []}
      roles={roles.data ?? []}
      ownerId={OWNER_ID}
      isLoading={members.isLoading || invitations.isLoading || roles.isLoading}
      isSaving={invite.isPending || revoke.isPending || remove.isPending || setRoles.isPending}
      invitationLink={link}
      onInvite={(email, roleIds) =>
        invite.mutate(
          { email, roleIds },
          {
            onSuccess: (invitation) =>
              setLink(`${window.location.origin}/invitations/accept?token=mock-${invitation.id}`),
          }
        )
      }
      onInviteDialogClosed={() => setLink(null)}
      onRevoke={(invitation) => revoke.mutate(invitation.id)}
      onRemove={(member) => remove.mutate(member.id)}
      onSetRoles={(member, roleIds) => setRoles.mutate({ memberId: member.id, roleIds })}
    />
  )
}
