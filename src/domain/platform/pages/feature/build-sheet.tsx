import { useState } from 'react'

import { platformActions, usePlatformTenants, useShapeOptions } from '@/api/platform.api'
import { Callout, Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDebounced } from '@/lib/use-debounced'
import { OPEN_HINT } from '../../adapters/access'
import { validateBuild, type BuildErrors } from '../../adapters/build'
import { checkShape, shapeForm, type ShapeForm } from '../../adapters/shape'
import { attempt, messageOf } from '../../notify'
import { OrganisationPicker } from '../ui/organisation-picker'
import { ShapeFields } from '../ui/shape-fields'
import { SheetScope } from './sheet-scope'

export function BuildSheet() {
  const [region, setRegion] = useState('')
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState<BuildErrors>({})
  const [edits, setEdits] = useState<Partial<ShapeForm>>({})
  const [pending, setPending] = useState(false)
  const [organisationIds, setOrganisationIds] = useState<string[]>([])
  const tenants = usePlatformTenants()
  const settled = useDebounced(region.trim(), 400)
  const query = useShapeOptions(settled)
  const options = settled === region.trim() ? query.data : undefined
  const form = options ? { ...shapeForm(options.launch), ...edits } : null
  const check = options && form ? checkShape(form, options, 0) : null

  const submit = async () => {
    if (pending) return
    const result = validateBuild({ region, limit })
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    if (!check?.shape) {
      toast('Check the cluster shape')
      return
    }
    const { shape } = check
    setErrors({})
    setPending(true)
    await attempt(async () => {
      await platformActions.buildDataPlane({ ...result.values, shape, organisationIds })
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
            <Button
              variant='pri'
              onClick={submit}
              disabled={pending || !check || Boolean(check.blocker)}
            >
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
            onChange={(e) => {
              setRegion(e.target.value)
              setEdits({})
            }}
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
        <Field label='Organisations' hint={OPEN_HINT}>
          <OrganisationPicker
            organisations={tenants.data ?? []}
            loading={tenants.isLoading}
            selected={organisationIds}
            error={undefined}
            onChange={setOrganisationIds}
          />
        </Field>
        {options && form && check ? (
          <ShapeFields
            options={options}
            form={form}
            check={check}
            onChange={(patch) => setEdits((current) => ({ ...current, ...patch }))}
          />
        ) : query.error && settled === region.trim() ? (
          <Callout tone='er' icon='alert'>
            {messageOf(query.error)}
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
