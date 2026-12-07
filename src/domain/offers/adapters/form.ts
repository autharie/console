import type { Schemas } from '@/api/api.client'

import {
  LIMIT_KEYS,
  type Availability,
  type BillingUnit,
  type CatalogueOffer,
  type LimitKey,
  type Limits,
  type PriceBasis,
} from '../types'
import { LIMIT_LABELS, limitInput, parseLimit } from './limits'
import { euroInput, parseEuros } from './price'
import { CODE_MAX, isValidCode } from './slug'

export const NAME_MAX = 100
export const DESCRIPTION_MAX = 500

export type FormField = 'code' | 'name' | 'description' | 'price' | LimitKey

export type OfferForm = {
  code: string
  name: string
  description: string
  price: string
  priceBasis: PriceBasis
  unit: BillingUnit
  limits: Record<LimitKey, string>
  availability: Availability
}

export type FormErrors = Partial<Record<FormField, string>>

export type OfferValues = {
  code: string
  name: string
  description: string | null
  priceMinor: number
  priceBasis: PriceBasis
  unit: BillingUnit
  limits: Limits
  availability: Availability
}

export type FormMode = 'create' | 'edit'

const blankLimits = (): Record<LimitKey, string> => ({
  deployments: '',
  users: '',
  mcp_servers: '',
  policies: '',
  webhooks: '',
})

export const emptyForm = (): OfferForm => ({
  code: '',
  name: '',
  description: '',
  price: '',
  priceBasis: 'including_tax',
  unit: 'per_deployment_month',
  limits: blankLimits(),
  availability: 'available',
})

export const formFromOffer = (offer: CatalogueOffer): OfferForm => ({
  code: offer.code,
  name: offer.name,
  description: offer.description ?? '',
  price: euroInput(offer.priceMinor),
  priceBasis: offer.priceBasis,
  unit: offer.unit,
  limits: {
    deployments: limitInput(offer.limits.deployments),
    users: limitInput(offer.limits.users),
    mcp_servers: limitInput(offer.limits.mcp_servers),
    policies: limitInput(offer.limits.policies),
    webhooks: limitInput(offer.limits.webhooks),
  },
  availability: offer.availability,
})

export function validateForm(
  form: OfferForm,
  mode: FormMode
): { errors: FormErrors } | { values: OfferValues } {
  const errors: FormErrors = {}
  const name = form.name.trim()
  const description = form.description.trim()
  const code = form.code.trim()

  if (!name) errors.name = 'Enter a title'
  else if (name.length > NAME_MAX) errors.name = `At most ${NAME_MAX} characters`

  if (description.length > DESCRIPTION_MAX) {
    errors.description = `At most ${DESCRIPTION_MAX} characters`
  }

  if (mode === 'create') {
    if (!code) errors.code = 'Enter a code'
    else if (code.length > CODE_MAX) errors.code = `At most ${CODE_MAX} characters`
    else if (!isValidCode(code)) {
      errors.code = 'Lowercase letters and digits, separated by single dashes'
    }
  }

  const priceMinor = parseEuros(form.price)
  if (priceMinor === null) errors.price = 'Enter a price in euros, such as 49 or 49.90'

  const limits: Limits = {
    deployments: null,
    users: null,
    mcp_servers: null,
    policies: null,
    webhooks: null,
  }
  for (const key of LIMIT_KEYS) {
    const parsed = parseLimit(form.limits[key])
    if (parsed.ok) limits[key] = parsed.value
    else errors[key] = `${LIMIT_LABELS[key]}: enter a whole number, or leave empty for no limit`
  }

  if (Object.keys(errors).length || priceMinor === null) return { errors }
  return {
    values: {
      code,
      name,
      description: description || null,
      priceMinor,
      priceBasis: form.priceBasis,
      unit: form.unit,
      limits,
      availability: form.availability,
    },
  }
}

export const toCreateRequest = (values: OfferValues): Schemas.CreateOfferRequest => ({
  code: values.code,
  name: values.name,
  ...(values.description === null ? {} : { description: values.description }),
  price_minor: values.priceMinor,
  price_basis: values.priceBasis,
  unit: values.unit,
  limits: values.limits,
  availability: values.availability,
})

export const toUpdateRequest = (values: OfferValues): Schemas.UpdateOfferRequest => ({
  name: values.name,
  description: values.description,
  price_minor: values.priceMinor,
  limits: values.limits,
  availability: values.availability,
})

export const priceChanged = (form: OfferForm, offer: CatalogueOffer | undefined) => {
  if (!offer) return false
  const minor = parseEuros(form.price)
  return minor !== null && minor !== offer.priceMinor
}

const FIELD_HINTS: ReadonlyArray<readonly [FormField, string]> = [
  ['code', 'code'],
  ['name', 'name'],
  ['description', 'description'],
  ['price', 'price'],
  ['deployments', 'deployments'],
  ['users', 'users'],
  ['mcp_servers', 'mcp_servers'],
  ['policies', 'policies'],
  ['webhooks', 'webhooks'],
]

export const fieldOfError = (message: string): FormField | null => {
  const text = message.toLowerCase()
  return FIELD_HINTS.find(([, hint]) => text.includes(hint))?.[0] ?? null
}
