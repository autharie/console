import { useState } from 'react'

import { useProviders } from '@/api/organisation.api'
import { useCanOperateFleet, usePlatformLocations, useSetLocation } from '@/api/platform.api'
import { isApiError } from '@/api/http'
import { Callout } from '@/components/mockup'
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
import { OptionCards } from '@/domain/deployment/pages/ui/option-cards'
import { FormCard } from '@/domain/offers/ui/form-card'
import { RowField } from '@/domain/offers/ui/row-field'
import {
  NO_CAP,
  REGION_MAX,
  capWarning,
  clustersText,
  emptyLocationForm,
  formFromLocation,
  locationKey,
  toSetRequest,
  validateLocation,
  type Location,
  type LocationErrors,
  type LocationForm,
} from '../../adapters/location'
import { messageOf } from '../../notify'
import { SheetScope } from './sheet-scope'

type Props = { location?: Location; taken: ReadonlyArray<string> }

function LocationFields({ location, taken }: Props) {
  const providers = useProviders()
  const save = useSetLocation()
  const choices = providers.data ?? []
  const [form, setForm] = useState<LocationForm>(() =>
    location ? formFromLocation(location) : emptyLocationForm(choices[0]?.id)
  )
  const [errors, setErrors] = useState<LocationErrors>({})
  const set = (patch: Partial<LocationForm>) => setForm((current) => ({ ...current, ...patch }))
  const provider = form.provider || (location ? '' : (choices[0]?.id ?? ''))
  const warning = location ? capWarning(form.cap, location.clustersInUse) : null

  const submit = () => {
    if (save.isPending) return
    const result = validateLocation(
      { ...form, provider },
      choices.map((choice) => choice.id),
      location ? [] : taken
    )
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    const { values } = result
    const key = locationKey(values.provider, values.region)
    save.mutate(
      { provider: values.provider, region: values.region, body: toSetRequest(values) },
      {
        onSuccess: () => {
          closeLayer()
          toast(`${key} ${location ? 'updated' : 'added'}, logged in Trail`)
        },
        onError: (error) => {
          if (isApiError(error) && error.status === 400) setErrors({ region: messageOf(error) })
          else toast(messageOf(error))
        },
      }
    )
  }

  return (
    <SheetFrame
      title={location ? `Edit ${location.key}` : 'Add location'}
      footer={
        <>
          <Button variant='ghost' onClick={closeLayer}>
            Cancel
          </Button>
          <Button variant='pri' onClick={submit} disabled={save.isPending}>
            {location ? 'Save' : 'Add location'}
          </Button>
        </>
      }
    >
      <FormCard title='Location'>
        {location ? (
          <>
            <RowField label='Provider' hint='Fixed once the location is saved.'>
              <Input aria-label='Provider' readOnly disabled value={location.provider} />
            </RowField>
            <RowField label='Region' hint='Fixed once the location is saved.'>
              <Input aria-label='Region' readOnly disabled value={location.region} />
            </RowField>
            <RowField label='Clusters in use' hint='Built clusters, every offer together.'>
              <Input
                aria-label='Clusters in use'
                readOnly
                disabled
                value={clustersText(location.clustersInUse)}
              />
            </RowField>
          </>
        ) : (
          <>
            <RowField
              label='Provider'
              hint='The cloud the platform builds in.'
              error={errors.provider}
            >
              <Select value={provider} onValueChange={(value) => set({ provider: value })}>
                <SelectTrigger
                  aria-label='Provider'
                  aria-invalid={errors.provider ? true : undefined}
                >
                  <SelectValue placeholder={providers.isLoading ? 'Loading…' : 'Choose'} />
                </SelectTrigger>
                <SelectContent>
                  {choices.map((choice) => (
                    <SelectItem key={choice.id} value={choice.id}>
                      {choice.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </RowField>
            <RowField
              label='Region'
              hint='As the provider names it, e.g. nl-ams.'
              error={errors.region}
            >
              <Input
                aria-label='Region'
                autoFocus
                className='font-mono'
                maxLength={REGION_MAX}
                placeholder='nl-ams'
                value={form.region}
                aria-invalid={errors.region ? true : undefined}
                onChange={(e) => set({ region: e.target.value })}
              />
            </RowField>
          </>
        )}
        <RowField
          label='Most clusters'
          hint='Built clusters the location may hold at once. Leave empty for no cap.'
          error={errors.cap}
        >
          <Input
            aria-label='Most clusters'
            inputMode='numeric'
            placeholder={NO_CAP}
            value={form.cap}
            aria-invalid={errors.cap ? true : undefined}
            onChange={(e) => set({ cap: e.target.value })}
          />
        </RowField>
      </FormCard>
      {warning ? (
        <Callout tone='wa' icon='alert' className='mb-4'>
          {warning}
        </Callout>
      ) : null}
      <div className='mb-4'>
        <OptionCards
          label='Status'
          value={form.open ? 'open' : 'closed'}
          options={[
            {
              value: 'open',
              title: 'Open',
              detail: 'New clusters are built here while it has room.',
            },
            {
              value: 'closed',
              title: 'Closed',
              detail: 'No new cluster is built here. Clusters already built keep running.',
            },
          ]}
          onChange={(value) => set({ open: value === 'open' })}
        />
      </div>
    </SheetFrame>
  )
}

export function LocationSheet({ arg }: { arg: string }) {
  const query = usePlatformLocations()
  const canOperate = useCanOperateFleet()
  const key = arg.startsWith('edit:') ? arg.slice('edit:'.length) : null
  const locations = query.data ?? []
  const location = key === null ? undefined : locations.find((l) => l.key === key)

  if (!canOperate) {
    return (
      <SheetScope>
        <SheetFrame title='Locations'>
          Changing a location needs the operate fleet right.
        </SheetFrame>
      </SheetScope>
    )
  }
  if (key !== null && !location) {
    return (
      <SheetScope>
        <SheetFrame title='Edit location'>
          {query.isLoading ? 'Loading…' : 'This location does not exist.'}
        </SheetFrame>
      </SheetScope>
    )
  }
  return (
    <SheetScope>
      <LocationFields
        key={location?.key ?? 'new'}
        location={location}
        taken={locations.map((l) => l.key)}
      />
    </SheetScope>
  )
}
