import { useState } from 'react'

import { useCreateOffer, usePlatformOffers, useUpdateOffer } from '@/api/platform.api'
import { isApiError } from '@/api/http'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { LIMIT_LABELS, NO_LIMIT } from '@/domain/offers/adapters/limits'
import { UNIT_LABEL } from '@/domain/offers/adapters/price'
import { CODE_MAX, sanitizeCode, slugFromTitle } from '@/domain/offers/adapters/slug'
import { LIMIT_KEYS, type CatalogueOffer } from '@/domain/offers/types'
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
      <Field label='Title' error={errors.name}>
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
      </Field>
      <Field
        label='Code'
        hint={offer ? 'The code cannot change.' : 'Fixed once the offer is saved.'}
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
      </Field>
      <Field label='Description' hint='Optional.' error={errors.description}>
        <Textarea
          aria-label='Description'
          rows={3}
          maxLength={DESCRIPTION_MAX}
          value={form.description}
          aria-invalid={errors.description ? true : undefined}
          onChange={(e) => set({ description: e.target.value })}
        />
      </Field>
      <div className='grid grid-cols-2 gap-x-4 max-sm:grid-cols-1'>
        <Field
          label='Price in euros'
          hint={
            priceChanged(form, offer) ? 'A new price applies to new deployments only.' : undefined
          }
          error={errors.price}
        >
          <Input
            aria-label='Price in euros'
            inputMode='decimal'
            placeholder='0.00'
            value={form.price}
            aria-invalid={errors.price ? true : undefined}
            onChange={(e) => set({ price: e.target.value })}
          />
        </Field>
        <Field label='Unit'>
          <Input aria-label='Unit' readOnly disabled value={UNIT_LABEL} />
        </Field>
      </div>
      <p className='m-0 mb-3 text-13 font-medium'>Limits</p>
      <div className='grid grid-cols-2 gap-x-4 max-sm:grid-cols-1'>
        {LIMIT_KEYS.map((key) => (
          <Field key={key} label={LIMIT_LABELS[key]} error={errors[key]}>
            <Input
              aria-label={LIMIT_LABELS[key]}
              inputMode='numeric'
              placeholder={NO_LIMIT}
              value={form.limits[key]}
              aria-invalid={errors[key] ? true : undefined}
              onChange={(e) => set({ limits: { ...form.limits, [key]: e.target.value } })}
            />
          </Field>
        ))}
      </div>
      <label className='mb-4 flex cursor-pointer items-center gap-2'>
        <Checkbox checked={form.selectable} onCheckedChange={(selectable) => set({ selectable })} />
        <span>Offered when creating a deployment</span>
      </label>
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
