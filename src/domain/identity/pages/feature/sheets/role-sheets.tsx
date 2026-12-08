import { useState } from 'react'

import { useCreateRole, useDeleteRole, useRoleDetail, useUpdateRole } from '@/api/identity.api'
import { closeLayer, confirmDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { RoleDetail } from '../../../adapters/iam-result'
import {
  buildRoleUpdate,
  emptyRoleDraft,
  hasRoleErrors,
  isEmptyUpdate,
  roleDraftErrors,
  roleDraftFromRole,
  type RoleDraft,
} from '../../../adapters/role-draft'
import { messageOf } from '../../../lib/errors'
import { CodeKey, Muted } from '../../ui/form'
import { RoleFields } from '../../ui/role-fields'
import { CloseFooter, SheetShell, SubmitFooter } from '../sheet-kit'

function useDraft(initial: RoleDraft) {
  const [draft, setDraft] = useState(initial)
  const [checked, setChecked] = useState(false)
  const errors = checked ? roleDraftErrors(draft) : {}
  const change = (patch: Partial<RoleDraft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const validate = () => {
    setChecked(true)
    const found = roleDraftErrors(draft)
    if (hasRoleErrors(found)) {
      toast('Check the highlighted fields')
      return false
    }
    return true
  }
  return { draft, errors, change, validate }
}

export function NewRoleSheet() {
  const create = useCreateRole()
  const { draft, errors, change, validate } = useDraft(emptyRoleDraft())

  const submit = async () => {
    if (!validate()) return
    try {
      const created = await create.mutateAsync(draft)
      closeLayer()
      toast(
        created.mfaError
          ? `Role ${draft.name.trim()} created, but the MFA requirement was refused: ${created.mfaError}`
          : `Role ${draft.name.trim()} created`
      )
    } catch (error) {
      toast(messageOf(error))
    }
  }

  return (
    <SheetShell
      sheetKey='newrole'
      title='New role'
      footer={<SubmitFooter label='Create role' onSubmit={submit} disabled={create.isPending} />}
    >
      <RoleFields draft={draft} errors={errors} onChange={change} disabled={create.isPending} />
    </SheetShell>
  )
}

export function RoleSheet({ id }: { id: string }) {
  const query = useRoleDetail(id)
  const role = query.data

  if (!role) {
    return (
      <SheetShell sheetKey={`role:${id}`} title='Role' footer={<CloseFooter />}>
        <Muted>
          {query.error ? messageOf(query.error) : 'Asking the data plane for this role…'}
        </Muted>
        {query.error ? (
          <Button size='sm' onClick={() => void query.refetch()}>
            Retry
          </Button>
        ) : null}
      </SheetShell>
    )
  }
  return <RoleForm key={`${role.id}:${role.updatedAt ?? ''}`} role={role} />
}

function RoleForm({ role }: { role: RoleDetail }) {
  const update = useUpdateRole()
  const remove = useDeleteRole()
  const { draft, errors, change, validate } = useDraft(roleDraftFromRole(role))
  const changes = buildRoleUpdate(role, draft)
  const busy = update.isPending || remove.isPending

  const submit = async () => {
    if (!validate()) return
    if (isEmptyUpdate(changes)) {
      closeLayer()
      return
    }
    try {
      await update.mutateAsync({ id: role.id, update: changes })
      closeLayer()
      toast('Role saved')
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const confirmDelete = () =>
    confirmDialog({
      title: `Delete role ${role.name}?`,
      body: 'Anyone holding it loses the permissions it grants. This cannot be undone.',
      typeToConfirm: role.name,
      confirmLabel: 'Delete role',
      danger: true,
      onConfirm: () => {
        void remove
          .mutateAsync({ id: role.id })
          .then(() => {
            closeLayer()
            toast(`Role ${role.name} deleted`)
          })
          .catch((error: unknown) => toast(messageOf(error)))
      },
    })

  return (
    <SheetShell
      sheetKey={`role:${role.id}`}
      title={<CodeKey>{role.name}</CodeKey>}
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          disabled={busy || isEmptyUpdate(changes)}
          left={
            <Button variant='outlineDanger' disabled={busy} onClick={confirmDelete}>
              Delete…
            </Button>
          }
        />
      }
    >
      <RoleFields draft={draft} errors={errors} onChange={change} disabled={busy} />
    </SheetShell>
  )
}
