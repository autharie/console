import { useState } from 'react'
import { PageRoles } from '@/domain/organisations/pages/ui/page-roles'
import { MEMBERS, ROLES } from '@/data/fixtures'

export function RolesPage() {
  const [roles, setRoles] = useState(ROLES)

  return (
    <PageRoles
      roles={roles}
      members={MEMBERS}
      isLoading={false}
      isSaving={false}
      onCreate={(name, permissions) =>
        setRoles((all) => [
          ...all,
          { id: `role_${all.length + 1}`, name, permissions, created_at: new Date().toISOString() },
        ])
      }
      onUpdate={(role, name, permissions) =>
        setRoles((all) =>
          all.map((entry) => (entry.id === role.id ? { ...entry, name, permissions } : entry))
        )
      }
      onDelete={(role) => setRoles((all) => all.filter((entry) => entry.id !== role.id))}
    />
  )
}
