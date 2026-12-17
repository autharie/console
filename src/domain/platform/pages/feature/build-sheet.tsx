import { useState } from 'react'

import {
  platformActions,
  usePlatformLocations,
  usePlatformTenants,
  useShapeOptions,
} from '@/api/platform.api'
import { Callout, Field } from '@/components/mockup'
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
import { OPEN_HINT } from '../../adapters/access'
import { buildRefusal, validateBuild, type BuildErrors } from '../../adapters/build'
import { buildChoices } from '../../adapters/location'
import { checkShape, shapeForm, type ShapeForm } from '../../adapters/shape'
import { messageOf } from '../../notify'
import { OrganisationPicker } from '../ui/organisation-picker'
import { ShapeFields } from '../ui/shape-fields'
import { SheetScope } from './sheet-scope'

export function BuildSheet() {
  const [choice, setChoice] = useState('')
  const [limit, setLimit] = useState('')
  const [errors, setErrors] = useState<BuildErrors>({})
  const [edits, setEdits] = useState<Partial<ShapeForm>>({})
  const [pending, setPending] = useState(false)
  const [organisationIds, setOrganisationIds] = useState<string[]>([])
  const tenants = usePlatformTenants()
  const locations = usePlatformLocations()
  const choices = buildChoices(locations.data ?? [])
  const region = choices.find((c) => c.key === choice && !c.disabled)?.region ?? ''
  const query = useShapeOptions(region)
  const options = region ? query.data : undefined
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
    try {
      await platformActions.buildDataPlane({ ...result.values, shape, organisationIds })
      closeLayer()
      toast('The data plane is being built')
    } catch (error) {
      const refusal = buildRefusal(error)
      if (refusal) setErrors({ region: refusal })
      toast(refusal ?? messageOf(error))
    }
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
        <Field
          label='Location'
          hint={
            locations.data && !choices.length
              ? 'No location is open. Open one in Locations first.'
              : 'The open locations. A full one is listed but cannot be picked.'
          }
          error={errors.region}
        >
          <Select
            value={choice}
            onValueChange={(value) => {
              setChoice(value)
              setEdits({})
              setErrors((current) => ({ ...current, region: undefined }))
            }}
          >
            <SelectTrigger aria-label='Location' aria-invalid={errors.region ? true : undefined}>
              <SelectValue placeholder={locations.isLoading ? 'Loading…' : 'Choose a location'} />
            </SelectTrigger>
            <SelectContent>
              {choices.map((c) => (
                <SelectItem key={c.key} value={c.key} disabled={c.disabled}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {locations.error ? (
          <Callout tone='er' icon='alert' className='mb-4'>
            {messageOf(locations.error)}
          </Callout>
        ) : null}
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
        ) : query.error && region ? (
          <Callout tone='er' icon='alert'>
            {messageOf(query.error)}
          </Callout>
        ) : null}
      </SheetFrame>
    </SheetScope>
  )
}
