import { useState } from 'react'

import { platformActions } from '@/api/platform.api'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/mockup'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { SheetScope } from './sheet-scope'

const PROVIDERS = ['Scaleway', 'OVHcloud', 'AWS', 'Customer']
const INSTALL = 'curl -sfL https://get.autharie.cloud/operator | TOKEN=dp_7Hq2… sh -'
const INSTALL_COPY = 'curl -sfL https://get.autharie.cloud/operator | sh -'

type Errors = { name?: string; region?: string }

export function RegisterSheet() {
  const [name, setName] = useState('')
  const [region, setRegion] = useState('')
  const [provider, setProvider] = useState(PROVIDERS[0])
  const [owner, setOwner] = useState('')
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const submit = async () => {
    const next: Errors = {}
    if (!/^[a-z0-9-]+$/.test(name.trim())) next.name = 'Lowercase letters, digits and dashes'
    if (!region.trim()) next.region = 'Enter a region'
    setErrors(next)
    if (next.name || next.region) {
      toast('Check the highlighted fields')
      return
    }
    await platformActions.registerDataPlane({
      name: name.trim(),
      region: region.trim(),
      provider,
      owner: owner.trim(),
    })
    closeLayer()
    toast('Registered. Run the install command on the cluster.')
  }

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
        <Field label='Name' error={errors.name}>
          <Input
            aria-label='Name'
            placeholder='fr-par-2'
            value={name}
            aria-invalid={errors.name ? true : undefined}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <div className='grid grid-cols-2 gap-x-4 max-sm:grid-cols-1'>
          <Field label='Region' error={errors.region}>
            <Input
              aria-label='Region'
              placeholder='fr-par'
              value={region}
              aria-invalid={errors.region ? true : undefined}
              onChange={(e) => setRegion(e.target.value)}
            />
          </Field>
          <Field label='Provider'>
            <Select value={provider} onValueChange={setProvider}>
              <SelectTrigger aria-label='Provider'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label='Owner'>
          <Input
            aria-label='Owner'
            placeholder='Autharie, or the customer who owns the cluster'
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          />
        </Field>
        <Field label='Deployment limit'>
          <Input
            aria-label='Deployment limit'
            inputMode='numeric'
            placeholder='No limit'
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </Field>
        <Field
          label='Install command'
          hint='Run it on a machine with k3s. The data plane turns Ready when it reports in.'
        >
          <div className='flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2.5 font-mono text-[12.5px] [overflow-wrap:anywhere]'>
            <span className='flex-1 leading-4'>{INSTALL}</span>
            <Button
              variant='ghost'
              size='sm-icon'
              aria-label='Copy'
              onClick={() => {
                void navigator.clipboard?.writeText(INSTALL_COPY)
                toast('Copied')
              }}
            >
              <Icon name='copy' />
            </Button>
          </div>
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}
