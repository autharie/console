import { useState } from 'react'

import { platformActions } from '@/api/platform.api'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { validateBuild, type BuildErrors } from '../../adapters/build'
import { attempt } from '../../notify'
import { SheetScope } from './sheet-scope'

export function BuildSheet() {
  const [region, setRegion] = useState('')
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState<BuildErrors>({})
  const [pending, setPending] = useState(false)

  const submit = async () => {
    if (pending) return
    const result = validateBuild({ region, limit })
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    setPending(true)
    await attempt(async () => {
      await platformActions.buildDataPlane(result.values)
      closeLayer()
      toast('The data plane is being built')
    })
    setPending(false)
  }

  return (
    <SheetScope>
      <SheetFrame
        title='Build data plane'
        footer={
          <>
            <Button variant='ghost' onClick={closeLayer}>
              Cancel
            </Button>
            <Button variant='pri' onClick={submit} disabled={pending}>
              Build data plane
            </Button>
          </>
        }
      >
        <p className='mt-0 mb-4 text-[13.5px] text-muted-foreground'>
          The platform creates a Launch cluster in its own cloud account and installs the data plane
          on it. It appears in the list while it is being built.
        </p>
        <Field label='Region' error={errors.region}>
          <Input
            aria-label='Region'
            placeholder='fr-par'
            value={region}
            aria-invalid={errors.region ? true : undefined}
            onChange={(e) => setRegion(e.target.value)}
          />
        </Field>
        <Field
          label='Deployment limit'
          hint='How many deployments this cluster accepts.'
          error={errors.limit}
        >
          <Input
            aria-label='Deployment limit'
            inputMode='numeric'
            placeholder='10'
            value={limit}
            aria-invalid={errors.limit ? true : undefined}
            onChange={(e) => setLimit(e.target.value)}
          />
        </Field>
      </SheetFrame>
    </SheetScope>
  )
}
