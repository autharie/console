import { useState } from 'react'

import { useCreateTheme, useRenameTheme } from '@/api/auth-themes.api'
import { Field } from '@/components/mockup'
import { DialogFrame, closeDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { messageOf } from '@/domain/branding/pages/feature/message'
import { go } from '@/lib/nav'

import { checkThemeName } from '../../model/themes'
import type { ThemeSummary } from '../../types'
import { themePath } from './theme-paths'
import { useRealmIds } from './use-realm-ids'

const BLANK = 'blank'

type NameFieldProps = {
  value: string
  error: string
  onChange: (value: string) => void
  onSubmit: () => void
}

function NameField({ value, error, onChange, onSubmit }: NameFieldProps) {
  return (
    <Field label='Name' error={error}>
      <Input
        autoFocus
        aria-label='Name'
        aria-invalid={error ? true : undefined}
        placeholder='Halloween'
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') onSubmit()
        }}
      />
    </Field>
  )
}

export function NewThemeDialog({ themes }: { themes: ReadonlyArray<ThemeSummary> }) {
  const ids = useRealmIds()
  const create = useCreateTheme()
  const [name, setName] = useState('')
  const [from, setFrom] = useState(BLANK)
  const [error, setError] = useState('')

  const submit = () => {
    if (create.isPending) return
    const checked = checkThemeName(name, themes)
    if (!checked.ok) {
      setError(checked.message)
      return
    }
    const copyOf = themes.find((theme) => theme.id === from) ?? null
    create.mutate(
      { name: checked.name, copyOf },
      {
        onSuccess: (id) => {
          closeDialog()
          toast(`${checked.name} created`)
          go(themePath(ids, id))
        },
        onError: (failure) => toast(messageOf(failure)),
      }
    )
  }

  return (
    <DialogFrame
      title='New theme'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' disabled={create.isPending} onClick={submit}>
            Create theme
          </Button>
        </>
      }
    >
      <NameField
        value={name}
        error={error}
        onChange={(next) => {
          setName(next)
          setError('')
        }}
        onSubmit={submit}
      />
      <Field label='Start from'>
        <Select value={from} onValueChange={setFrom}>
          <SelectTrigger aria-label='Start from'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={BLANK}>Default pages</SelectItem>
            {themes.map((theme) => (
              <SelectItem key={theme.id} value={theme.id}>
                Copy of {theme.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </DialogFrame>
  )
}

type RenameProps = { theme: ThemeSummary; themes: ReadonlyArray<ThemeSummary> }

export function RenameThemeDialog({ theme, themes }: RenameProps) {
  const rename = useRenameTheme()
  const [name, setName] = useState(theme.name)
  const [error, setError] = useState('')

  const submit = () => {
    if (rename.isPending) return
    const checked = checkThemeName(name, themes, theme.id)
    if (!checked.ok) {
      setError(checked.message)
      return
    }
    if (checked.name === theme.name) {
      closeDialog()
      return
    }
    rename.mutate(
      { themeId: theme.id, name: checked.name },
      {
        onSuccess: () => {
          closeDialog()
          toast(`Renamed to ${checked.name}`)
        },
        onError: (failure) => toast(messageOf(failure)),
      }
    )
  }

  return (
    <DialogFrame
      title='Rename theme'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' disabled={rename.isPending} onClick={submit}>
            Rename
          </Button>
        </>
      }
    >
      <NameField
        value={name}
        error={error}
        onChange={(next) => {
          setName(next)
          setError('')
        }}
        onSubmit={submit}
      />
    </DialogFrame>
  )
}
