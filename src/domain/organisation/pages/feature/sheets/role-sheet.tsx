import { useState } from 'react'

import { useAddCustomRole } from '@/api/organisation.api'
import { Box, Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { ORG_PERMISSIONS } from '../../../data/org-fixtures'
import { FormInput, ToggleRow } from '../../ui/form-parts'
import { SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '../use-sheet-param'

export function NewRoleSheet() {
  useClearSheetOnClose(sheetKey('neworole'))
  const add = useAddCustomRole()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [granted, setGranted] = useState<string[]>([ORG_PERMISSIONS[0]])
  const [error, setError] = useState<string>()

  const toggle = (permission: string, on: boolean) =>
    setGranted((current) =>
      on ? [...current, permission] : current.filter((p) => p !== permission)
    )

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the role a name')
      toast('Check the highlighted fields')
      return
    }
    add.mutate(
      {
        name: trimmed,
        description: description.trim(),
        permissions: ORG_PERMISSIONS.filter((p) => granted.includes(p)),
      },
      {
        onSuccess: () => {
          closeLayer()
          toast(`Role ${trimmed} created`)
        },
      }
    )
  }

  return (
    <SheetFrame
      title='New custom role'
      footer={<SheetFooter confirmLabel='Create role' onConfirm={submit} />}
    >
      <FormInput
        label='Name'
        value={name}
        placeholder='Support engineer'
        error={error}
        onValueChange={(v) => {
          setName(v)
          setError(undefined)
        }}
      />
      <FormInput
        label='Description'
        value={description}
        placeholder='Who gets this role'
        onValueChange={setDescription}
      />
      <Field label='Permissions'>
        <Box>
          {ORG_PERMISSIONS.map((p) => (
            <ToggleRow
              key={p}
              label={p}
              checked={granted.includes(p)}
              onCheckedChange={(on) => toggle(p, on)}
            />
          ))}
        </Box>
      </Field>
    </SheetFrame>
  )
}
