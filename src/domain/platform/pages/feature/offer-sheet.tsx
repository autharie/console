import { useState } from 'react'

import { useCreateOffer, usePlatformOffers, useUpdateOffer } from '@/api/platform.api'
import { isApiError } from '@/api/http'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  emptyForm,
  fieldOfError,
  formFromOffer,
  priceChanged,
  toCreateRequest,
  toUpdateRequest,
  validateForm,
  type FormErrors,
  type OfferForm,
} from '@/domain/offers/adapters/form'
import { LIMIT_HINTS, LIMIT_LABELS, NO_LIMIT } from '@/domain/offers/adapters/limits'
import { BASIS_LABEL, UNIT_OPTIONS, unitLabel } from '@/domain/offers/adapters/price'
import { CODE_MAX, sanitizeCode, slugFromTitle } from '@/domain/offers/adapters/slug'
import { FormCard } from '@/domain/offers/ui/form-card'
import { RowField } from '@/domain/offers/ui/row-field'
import { LIMIT_KEYS, type CatalogueOffer } from '@/domain/offers/types'
import { OptionCards } from '@/domain/deployment/pages/ui/option-cards'
import { messageOf } from '../../notify'
import { SheetScope } from './sheet-scope'

type Props = { offer?: CatalogueOffer }

function OfferFields({ offer }: Props) {
  const mode = offer ? 'edit' : 'create'
  const create = useCreateOffer()
  const update = useUpdateOffer()
  const [form, setForm] = useState<OfferForm>(() => (offer ? formFromOffer(offer) : emptyForm()))
  const [codeTouched, setCodeTouched] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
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
        {mode === 'create' ? (
          <OptionCards
            label='Price entered'
            value={form.priceBasis}
            options={[
              {
                value: 'including_tax',
                title: BASIS_LABEL.including_tax,
                detail: 'The price is what the customer pays.',
              },
              {
                value: 'excluding_tax',
                title: BASIS_LABEL.excluding_tax,
                detail: 'The VAT is added when the offer is saved.',
              },
            ]}
            onChange={(value) =>
              set({ priceBasis: value === 'excluding_tax' ? 'excluding_tax' : 'including_tax' })
            }
          />
        ) : (
          <RowField label='Price entered' hint='Fixed once the offer is saved.'>
            <Input
              aria-label='Price entered'
              readOnly
              disabled
              value={BASIS_LABEL[form.priceBasis]}
            />
          </RowField>
        )}
        <RowField
          label={`Monthly price in euros (${form.priceBasis === 'excluding_tax' ? 'HT' : 'TTC'})`}
          hint={
            priceChanged(form, offer)
              ? 'A new price applies to new deployments only.'
              : 'Charged every month, for the time really used.'
          }
          error={errors.price}
        >
          <Input
            aria-label='Monthly price in euros'
            inputMode='decimal'
            placeholder='0.00'
            value={form.price}
            aria-invalid={errors.price ? true : undefined}
            onChange={(e) => set({ price: e.target.value })}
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
      <FormCard>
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
      </FormCard>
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
