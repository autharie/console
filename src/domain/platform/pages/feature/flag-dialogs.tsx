import { useState } from 'react'

import { platformActions } from '@/api/platform.api'
import { Field } from '@/components/mockup'
import { DialogFrame, DialogText, closeDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import type { Tenant } from '@/domain/shared/types'
import { go, platformPath, withSearch } from '@/lib/nav'
import { attempt } from '../../notify'
import type { Flag } from '../../types'
import { FlagKey } from '../ui/cells'

const KEY_PATTERN = /^[a-z][a-z0-9_]*$/

export function AssignDialog({ flag, tenants }: { flag: Flag; tenants: Tenant[] }) {
  const [value, setValue] = useState<'on' | 'off'>('on')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const q = query.toLowerCase()
  const shown = tenants.filter((t) => `${t.name} ${t.slug}`.toLowerCase().includes(q))

  const toggle = (id: string, on: boolean) =>
    setPicked((cur) => (on ? [...cur, id] : cur.filter((x) => x !== id)))

  const assign = async () => {
    await attempt(async () => {
      const { failed, message } = await platformActions.assignFlag(flag.key, picked, value)
      closeDialog()
      const done = picked.length - failed
      const plural = (n: number) => `${n} organisation${n === 1 ? '' : 's'}`
      if (failed === 0) toast(`${flag.key} set ${value} for ${plural(done)}`)
      else if (done === 0) toast(message || `${flag.key} could not be set`)
      else toast(`${flag.key} set ${value} for ${plural(done)}, ${failed} failed: ${message}`)
    })
  }

  return (
    <DialogFrame
      title={
        <>
          Assign <FlagKey>{flag.key}</FlagKey>
        </>
      }
      footer={
        <>
          <span className='mr-auto self-center text-[13px] text-muted-foreground'>
            {picked.length} selected
          </span>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' disabled={!picked.length} onClick={assign}>
            Assign
          </Button>
        </>
      }
    >
      <DialogText>
        Pick the organisations and the value to set. Organisations that already have an override are
        listed too, and will be changed.
      </DialogText>
      <Segmented
        className='mb-3'
        value={value}
        onValueChange={setValue}
        options={[
          { value: 'on', label: 'Turn on' },
          { value: 'off', label: 'Turn off' },
        ]}
      />
      <Input
        className='mb-2 h-8'
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder='Search organisations'
        aria-label='Search organisations'
        autoComplete='off'
      />
      <div className='mb-2 max-h-[260px] overflow-auto rounded-lg border border-border'>
        {shown.map((t) => {
          const current = flag.overrides[t.id]
          return (
            <label
              key={t.id}
              className='flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0'
            >
              <Checkbox
                value={t.id}
                checked={picked.includes(t.id)}
                onCheckedChange={(on) => toggle(t.id, on)}
              />
              <span>
                <span className='font-medium'>{t.name}</span>
                <span className='block text-[12.5px]/[18px] text-subtle'>
                  {t.plan} ·{' '}
                  {current
                    ? `now ${current.value ? 'on' : 'off'} (override)`
                    : `follows the default (${flag.defaultOn ? 'on' : 'off'})`}
                </span>
              </span>
            </label>
          )
        })}
      </div>
    </DialogFrame>
  )
}

export function NewFlagDialog({ existing }: { existing: string[] }) {
  const [key, setKey] = useState('')
  const [description, setDescription] = useState('')
  const [defaultOn, setDefaultOn] = useState(false)
  const [error, setError] = useState('')

  const create = async () => {
    const k = key.trim()
    if (!KEY_PATTERN.test(k)) {
      setError('Use lowercase letters, digits and underscores, starting with a letter')
      return
    }
    if (existing.includes(k)) {
      setError('This flag already exists')
      return
    }
    await attempt(async () => {
      await platformActions.createFlag({ key: k, description: description.trim(), defaultOn })
      closeDialog()
      go(withSearch(platformPath('features'), { flag: k }))
      toast(`${k} created`)
    })
  }

  return (
    <DialogFrame
      title='New flag'
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='pri' onClick={create}>
            Create flag
          </Button>
        </>
      }
    >
      <DialogText>
        The key is what the code reads. Choose the default, then assign the flag to organisations.
      </DialogText>
      <Field
        label='Key'
        hint='Lowercase letters, digits and underscores.'
        error={error || undefined}
      >
        <Input
          data-autofocus=''
          value={key}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            setKey(e.target.value)
            setError('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void create()
            }
          }}
          autoComplete='off'
          spellCheck={false}
          placeholder='saml_sso'
        />
      </Field>
      <Field label='Description'>
        <Input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          autoComplete='off'
          placeholder='What it turns on'
        />
      </Field>
      <div className='flex items-center gap-4 py-1'>
        <span className='flex-1'>
          <span className='font-medium'>On by default</span>
          <span className='block text-[12.5px]/[18px] text-subtle'>
            Organisations without an override get this value
          </span>
        </span>
        <Switch checked={defaultOn} onCheckedChange={setDefaultOn} aria-label='On by default' />
      </div>
    </DialogFrame>
  )
}
