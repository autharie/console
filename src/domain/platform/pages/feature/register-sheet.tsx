import { useState } from 'react'

import { platformActions, usePlatformTenants } from '@/api/platform.api'
import { CopyButton, Field, Icon } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { installCommand } from '../../adapters/install'
import { attempt } from '../../notify'
import type { RegisteredCredential } from '../../types'
import { SheetScope } from './sheet-scope'

const SHARED = 'shared'

type Errors = { region?: string; cpu?: string; memory?: string; storage?: string; limit?: string }

const positive = (value: string) => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

function Registered({ credential }: { credential: RegisteredCredential }) {
  return (
    <SheetFrame title='Data plane registered' footer={<Button onClick={closeLayer}>Close</Button>}>
      <Field
        label='Install command'
        hint='Shown once. Run it on a machine with k3s. The data plane turns Ready when it reports in.'
      >
        <div className='flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5 font-mono text-[12.5px] [overflow-wrap:anywhere]'>
          <span className='flex-1 leading-4'>{installCommand(credential.secret)}</span>
          <Button
            variant='ghost'
            size='sm-icon'
            aria-label='Copy'
            onClick={() => {
              void navigator.clipboard?.writeText(installCommand(credential.secret))
              toast('Copied')
            }}
          >
            <Icon name='copy' />
          </Button>
        </div>
      </Field>
      <Field label='Client id'>
        <CopyButton value={credential.clientId} onCopied={() => toast('Copied')} />
      </Field>
    </SheetFrame>
  )
}

export function RegisterSheet() {
  const tenants = usePlatformTenants().data ?? []
  const [region, setRegion] = useState('')
  const [owner, setOwner] = useState(SHARED)
  const [cpu, setCpu] = useState('')
  const [memory, setMemory] = useState('')
  const [storage, setStorage] = useState('')
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [credential, setCredential] = useState<RegisteredCredential | null>(null)

  const submit = async () => {
    const cpuCores = positive(cpu)
    const memoryGib = positive(memory)
    const storageGib = positive(storage)
    const maxDeployments = limit.trim() ? positive(limit) : null
    const next: Errors = {}
    if (!region.trim()) next.region = 'Enter a region'
    if (cpuCores === null) next.cpu = 'Enter a number of vCPU'
    if (memoryGib === null) next.memory = 'Enter a size in GiB'
    if (storageGib === null) next.storage = 'Enter a size in GiB'
    if (limit.trim() && maxDeployments === null) next.limit = 'Enter a whole number'
    setErrors(next)
    if (
      Object.keys(next).length ||
      cpuCores === null ||
      memoryGib === null ||
      storageGib === null
    ) {
      toast('Check the highlighted fields')
      return
    }
    await attempt(async () => {
      const created = await platformActions.registerDataPlane({
        region: region.trim(),
        organisationId: owner === SHARED ? '' : owner,
        cpuCores,
        memoryGib,
        storageGib,
        maxDeployments,
      })
      setCredential(created)
      toast('Registered. Run the install command on the cluster.')
    })
  }

  if (credential)
    return (
      <SheetScope>
        <Registered credential={credential} />
      </SheetScope>
    )

  return (
    <SheetScope>
      <SheetFrame
        title='Register data plane'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' onClick={submit}>
              Register
            </Button>
          </>
        }
      >
        <Field label='Region' error={errors.region}>
          <Input
            aria-label='Region'
            placeholder='fr-par'
            value={region}
            aria-invalid={errors.region ? true : undefined}
            onChange={(e) => setRegion(e.target.value)}
          />
        </Field>
        <Field label='Owner'>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger aria-label='Owner'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SHARED}>Autharie (shared)</SelectItem>
              {tenants.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className='grid grid-cols-3 gap-x-4 max-sm:grid-cols-1'>
          <Field label='vCPU' error={errors.cpu}>
            <Input
              aria-label='vCPU'
              inputMode='decimal'
              placeholder='16'
              value={cpu}
              aria-invalid={errors.cpu ? true : undefined}
              onChange={(e) => setCpu(e.target.value)}
            />
          </Field>
          <Field label='Memory (GiB)' error={errors.memory}>
            <Input
              aria-label='Memory (GiB)'
              inputMode='decimal'
              placeholder='64'
              value={memory}
              aria-invalid={errors.memory ? true : undefined}
              onChange={(e) => setMemory(e.target.value)}
            />
          </Field>
          <Field label='Storage (GiB)' error={errors.storage}>
            <Input
              aria-label='Storage (GiB)'
              inputMode='decimal'
              placeholder='500'
              value={storage}
              aria-invalid={errors.storage ? true : undefined}
              onChange={(e) => setStorage(e.target.value)}
            />
          </Field>
        </div>
        <Field label='Deployment limit' error={errors.limit}>
          <Input
            aria-label='Deployment limit'
            inputMode='numeric'
            placeholder='No limit'
            value={limit}
            aria-invalid={errors.limit ? true : undefined}
            onChange={(e) => setLimit(e.target.value)}
          />
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}
