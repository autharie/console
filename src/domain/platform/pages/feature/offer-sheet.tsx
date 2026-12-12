import { useState } from 'react'

import {
  useCreateOffer,
  usePlatformOffers,
  useSharedDataPlanes,
  useUpdateOffer,
} from '@/api/platform.api'
import { isApiError } from '@/api/http'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Callout } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  PROFILE_OPTIONS,
  emptyForm,
  fieldOfError,
  formFromOffer,
  priceChanged,
  profileLabel,
  toCreateRequest,
  toUpdateRequest,
  validateForm,
  type FormErrors,
  type OfferForm,
} from '@/domain/offers/adapters/form'
import { buildsItsCluster } from '@/domain/offers/adapters/hosting'
import { LIMIT_HINTS, LIMIT_LABELS, NO_LIMIT } from '@/domain/offers/adapters/limits'
import {
  UNIT_OPTIONS,
  formatEuros,
  parseEuros,
  parsePercent,
  unitLabel,
  withVat,
} from '@/domain/offers/adapters/price'
import { CODE_MAX, sanitizeCode, slugFromTitle } from '@/domain/offers/adapters/slug'
import { FormCard } from '@/domain/offers/ui/form-card'
import { RowField } from '@/domain/offers/ui/row-field'
import { LIMIT_KEYS, type CatalogueOffer } from '@/domain/offers/types'
import { MultiOptionCards, OptionCards } from '@/domain/deployment/pages/ui/option-cards'
import { messageOf } from '../../notify'
import { SheetScope } from './sheet-scope'

type Props = { offer?: CatalogueOffer }

/** The price with the VAT added, as it is typed, or a dash while it is not a price. */
function includingTax(price: string, vat: string) {
  const minor = parseEuros(price)
  const rate = parsePercent(vat)
  return minor === null || rate === null ? '—' : `${formatEuros(withVat(minor, rate))} TTC / month`
}

function OfferFields({ offer }: Props) {
  const mode = offer ? 'edit' : 'create'
  const create = useCreateOffer()
  const update = useUpdateOffer()
  const [form, setForm] = useState<OfferForm>(() => (offer ? formFromOffer(offer) : emptyForm()))
  const [codeTouched, setCodeTouched] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const planes = useSharedDataPlanes()
  const ownCluster = buildsItsCluster(form.profile)
  const pending = create.isPending || update.isPending
  const set = (patch: Partial<OfferForm>) => setForm((current) => ({ ...current, ...patch }))

  const refused = (error: unknown) => {
    const message = messageOf(error)
    if (isApiError(error) && error.status === 409 && mode === 'create') {
      setErrors({ code: message })
      return
    }
    const field = isApiError(error) && error.status === 400 ? fieldOfError(message) : null
    if (field) setErrors({ [field]: message })
    else toast(message)
  }

  const submit = () => {
    if (pending) return
    const result = validateForm(form, mode)
    if ('errors' in result) {
      setErrors(result.errors)
      toast('Check the highlighted fields')
      return
    }
    setErrors({})
    const { values } = result
    const done = (verb: string) => {
      closeLayer()
      toast(`${values.name} ${verb}`)
    }
    if (offer) {
      update.mutate(
        { code: offer.code, body: toUpdateRequest(values) },
        { onSuccess: () => done('updated'), onError: refused }
      )
    } else {
      create.mutate(toCreateRequest(values), {
        onSuccess: () => done('created'),
        onError: refused,
      })
    }
  }

  return (
    <SheetFrame
      title={offer ? `Edit ${offer.name}` : 'New offer'}
      footer={
        <>
          <Button variant='ghost' onClick={closeLayer}>
            Cancel
          </Button>
          <Button variant='pri' onClick={submit} disabled={pending}>
            {offer ? 'Save' : 'Create offer'}
          </Button>
        </>
      }
    >
      {ownCluster ? (
        <Callout tone='neutral' icon='info' className='mb-4'>
          A cluster is built for each deployment of this offer. It names no data plane.
        </Callout>
      ) : form.dataPlaneIds.length === 0 ? (
        <Callout tone='wa' icon='tri' className='mb-4'>
          {form.availability === 'available'
            ? 'This offer is public, but no data plane is selected. Pick at least one so customers can use it.'
            : 'This offer has no data plane, so it is not valid. Pick at least one before making it public.'}
        </Callout>
      ) : null}
      <FormCard title='General'>
        <RowField label='Title' hint='The name customers see.' error={errors.name}>
          <Input
            aria-label='Title'
            autoFocus
            maxLength={NAME_MAX}
            value={form.name}
            aria-invalid={errors.name ? true : undefined}
            onChange={(e) =>
              set({
                name: e.target.value,
                ...(offer || codeTouched ? {} : { code: slugFromTitle(e.target.value) }),
              })
            }
          />
        </RowField>
        <RowField
          label='Code'
          hint={
            offer
              ? 'The identifier used by the API. It cannot change.'
              : 'The identifier used by the API. Fixed once the offer is saved.'
          }
          error={errors.code}
        >
          <Input
            aria-label='Code'
            className='font-mono'
            maxLength={CODE_MAX}
            readOnly={Boolean(offer)}
            disabled={Boolean(offer)}
            value={form.code}
            aria-invalid={errors.code ? true : undefined}
            onChange={(e) => {
              setCodeTouched(true)
              set({ code: sanitizeCode(e.target.value) })
            }}
          />
        </RowField>
        {mode === 'create' ? (
          <OptionCards
            label='Profile'
            value={form.profile}
            options={PROFILE_OPTIONS.map((option) => ({
              value: option.value,
              title: option.title,
              detail: option.detail,
            }))}
            onChange={(value) => {
              const profile = PROFILE_OPTIONS.find((option) => option.value === value)
              if (profile) set({ profile: profile.value })
            }}
          />
        ) : (
          <RowField label='Profile' hint='Fixed once the offer is saved.'>
            <Input aria-label='Profile' readOnly disabled value={profileLabel(form.profile)} />
          </RowField>
        )}
        <RowField label='Description' hint='Optional.' error={errors.description}>
          <Textarea
            aria-label='Description'
            rows={3}
            maxLength={DESCRIPTION_MAX}
            value={form.description}
            aria-invalid={errors.description ? true : undefined}
            onChange={(e) => set({ description: e.target.value })}
          />
        </RowField>
      </FormCard>
      <FormCard title='Pricing'>
        <RowField
          label='Price excluding tax (HT)'
          hint={
            priceChanged(form, offer)
              ? 'A new price applies to new deployments only.'
              : 'Per month, for the time really used.'
          }
          error={errors.price}
        >
          <Input
            aria-label='Price excluding tax'
            inputMode='decimal'
            placeholder='0.00'
            value={form.price}
            aria-invalid={errors.price ? true : undefined}
            onChange={(e) => set({ price: e.target.value })}
          />
        </RowField>
        <RowField label='VAT rate (%)' hint='Added to the price excluding tax.' error={errors.vat}>
          <Input
            aria-label='VAT rate'
            inputMode='decimal'
            placeholder='20'
            value={form.vat}
            aria-invalid={errors.vat ? true : undefined}
            onChange={(e) => set({ vat: e.target.value })}
          />
        </RowField>
        <RowField label='Price including tax (TTC)' hint='What the customer pays each month.'>
          <Input
            aria-label='Price including tax'
            readOnly
            disabled
            value={includingTax(form.price, form.vat)}
          />
        </RowField>
        {mode === 'create' ? (
          <OptionCards
            label='Unit'
            value={form.unit}
            options={UNIT_OPTIONS.map((option) => ({
              value: option.value,
              title: option.label,
            }))}
            onChange={(value) => {
              const unit = UNIT_OPTIONS.find((option) => option.value === value)
              if (unit) set({ unit: unit.value })
            }}
          />
        ) : (
          <RowField label='Unit' hint='Fixed once the offer is saved.'>
            <Input aria-label='Unit' readOnly disabled value={unitLabel(form.unit)} />
          </RowField>
        )}
      </FormCard>
      {ownCluster ? null : (
        <FormCard>
          {planes.data?.length ? (
            <MultiOptionCards
              label='Data planes'
              hint='The shared data planes its deployments run on. With several, a deployment goes to the one that has room.'
              values={form.dataPlaneIds}
              options={planes.data.map((plane) => ({
                value: plane.id,
                title: plane.name,
                detail: `${plane.region} · ${plane.label}`,
              }))}
              onChange={(dataPlaneIds) => set({ dataPlaneIds })}
            />
          ) : (
            <p className='m-0 text-[13.5px] text-muted-foreground'>
              {planes.isLoading
                ? 'Loading the data planes…'
                : 'No shared data plane is registered yet.'}
            </p>
          )}
          {errors.data_planes ? (
            <p role='alert' className='m-0 text-[12.5px] text-er'>
              {errors.data_planes}
            </p>
          ) : null}
        </FormCard>
      )}
      <FormCard title='Limits' description='Leave a field empty for no limit.'>
        {LIMIT_KEYS.map((key) => (
          <RowField key={key} label={LIMIT_LABELS[key]} hint={LIMIT_HINTS[key]} error={errors[key]}>
            <Input
              aria-label={LIMIT_LABELS[key]}
              inputMode='numeric'
              placeholder={NO_LIMIT}
              value={form.limits[key]}
              aria-invalid={errors[key] ? true : undefined}
              onChange={(e) => set({ limits: { ...form.limits, [key]: e.target.value } })}
            />
          </RowField>
        ))}
      </FormCard>
      <div className='mb-4'>
        <OptionCards
          label='Visibility'
          value={form.availability}
          options={[
            {
              value: 'available',
              title: 'Available',
              detail: 'Visible and usable when creating a new deployment.',
            },
            {
              value: 'hidden',
              title: 'Hidden',
              detail: 'Not offered for new deployments. Existing ones keep it.',
            },
          ]}
          onChange={(value) =>
            set({ availability: value === 'available' ? 'available' : 'hidden' })
          }
        />
      </div>
    </SheetFrame>
  )
}

export function OfferSheet({ arg }: { arg: string }) {
  const query = usePlatformOffers()
  const code = arg.startsWith('edit:') ? arg.slice('edit:'.length) : null
  const offer = code === null ? undefined : query.data?.find((o) => o.code === code)

  if (code !== null && !offer) {
    return (
      <SheetScope>
        <SheetFrame title='Edit offer'>
          {query.isLoading ? 'Loading…' : 'This offer does not exist.'}
        </SheetFrame>
      </SheetScope>
    )
  }
  if (offer?.legacy) {
    return (
      <SheetScope>
        <SheetFrame title={offer.name}>Legacy offers are read only.</SheetFrame>
      </SheetScope>
    )
  }
  return (
    <SheetScope>
      <OfferFields key={offer?.code ?? 'new'} offer={offer} />
    </SheetScope>
  )
}
