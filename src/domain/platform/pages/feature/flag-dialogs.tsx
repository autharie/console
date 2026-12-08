import { useState } from 'react'

import { platformActions } from '@/api/platform.api'
import { DialogFrame, DialogText, closeDialog, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import type { Tenant } from '@/domain/shared/types'
import { attempt } from '../../notify'
import type { Flag } from '../../types'
import { FlagKey } from '../ui/cells'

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
