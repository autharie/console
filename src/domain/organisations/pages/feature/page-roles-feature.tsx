import {
  useCreateRole,
  useDeleteRole,
  useGetMembers,
  useGetRoles,
  useUpdateRole,
} from '@/api/organisation.api'
import { PageRoles } from '../ui/page-roles'

export default function PageRolesFeature() {
  const roles = useGetRoles()
  const members = useGetMembers()
  const create = useCreateRole()
  const update = useUpdateRole()
  const remove = useDeleteRole()

  return (
    <PageRoles
      roles={roles.data ?? []}
      members={members.data ?? []}
      isLoading={roles.isLoading || members.isLoading}
      isSaving={create.isPending || update.isPending || remove.isPending}
      onCreate={(name, permissions) => create.mutate({ name, permissions })}
      onUpdate={(role, name, permissions) => update.mutate({ roleId: role.id, name, permissions })}
      onDelete={(role) => remove.mutate(role.id)}
    />
  )
}
