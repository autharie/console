import { createRole, saveRole, useIdentityRoles } from '@/api/identity.api'
import { Box, RowList } from '@/components/mockup'
import { closeLayer, confirmByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { fmt } from '@/lib/seeded'

import { isRoleName } from '../../../lib/text'
import { ChipPicker, CodeKey, Mono, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

export function NewRoleSheet() {
  const roles = useIdentityRoles().data
  const { values, set, errors, setErrors } = useFields({
    name: '',
    description: '',
    includes: [] as string[],
  })

  const submit = async () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits, dashes and underscores',
        test: isRoleName,
      },
    ])
    if (reportErrors(found, setErrors)) return
    const name = values.name.trim()
    if (roles?.some((r) => r.name === name)) {
      setErrors({ name: 'This role already exists' })
      return
    }
    await createRole({ name, description: values.description, includes: values.includes })
    closeLayer()
    toast(`Role ${name} created`)
  }

  return (
    <SheetShell
      sheetKey='newrole'
      title='New role'
      footer={<SubmitFooter label='Create role' onSubmit={submit} />}
    >
      <TextField
        label='Name'
        placeholder='pharmacist'
        hint='Appears in tokens. Lowercase letters, digits, dashes and underscores.'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Description'
        placeholder='What this role lets someone do'
        value={values.description}
        onChange={(v) => set('description', v)}
      />
      <ChipPicker
        label='Includes'
        options={(roles ?? []).map((r) => r.name)}
        value={values.includes}
        hint='Users with this role also get the roles you pick here.'
        onChange={(v) => set('includes', v)}
      />
    </SheetShell>
  )
}

export function RoleSheet({ id }: { id: string }) {
  const role = useIdentityRoles().data?.find((r) => r.id === id)
  if (!role) return null
  return <RoleForm key={role.id} id={id} />
}

function RoleForm({ id }: { id: string }) {
  const roles = useIdentityRoles().data
  const role = roles?.find((r) => r.id === id)
  const { values, set } = useFields({
    description: role?.description ?? '',
    includes: role ? [...role.includes] : [],
  })
  if (!role) return null

  const submit = async () => {
    await saveRole(id, values.description, values.includes)
    closeLayer()
    toast('Role saved')
  }

  return (
    <SheetShell
      sheetKey={`role:${id}`}
      title={<CodeKey>{role.name}</CodeKey>}
      footer={
        <SubmitFooter
          label='Save'
          onSubmit={submit}
          left={
            <Button variant='outlineDanger' onClick={() => confirmByKey(`delrole:${id}`)}>
              Delete
            </Button>
          }
        />
      }
    >
      <Box>
        <RowList
          rows={[
            { label: 'Users', value: fmt(role.users) },
            { label: 'Used by', value: role.usedBy },
            { label: 'In tokens as', value: <Mono>realm_access.roles</Mono> },
          ]}
        />
      </Box>
      <div className='mt-6' />
      <TextField
        label='Description'
        value={values.description}
        onChange={(v) => set('description', v)}
      />
      <ChipPicker
        label='Includes'
        options={(roles ?? []).filter((r) => r.name !== role.name).map((r) => r.name)}
        value={values.includes}
        hint='Users with this role also get these.'
        onChange={(v) => set('includes', v)}
      />
    </SheetShell>
  )
}
