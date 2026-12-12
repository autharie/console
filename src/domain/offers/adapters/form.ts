import type { Schemas } from '@/api/api.client'

import {
  LIMIT_KEYS,
  type Availability,
  type BillingUnit,
  type CatalogueOffer,
  type LimitKey,
  type Limits,
} from '../types'
import { buildsItsCluster } from './hosting'
import { LIMIT_LABELS, limitInput, parseLimit } from './limits'
import { euroInput, parseEuros, parsePercent, percentInput } from './price'
import { CODE_MAX, isValidCode } from './slug'

export const DEFAULT_VAT_PERCENT = '20'
export const NAME_MAX = 100
export const DESCRIPTION_MAX = 500

export type FormField = 'code' | 'name' | 'description' | 'price' | 'vat' | 'data_planes' | LimitKey

export type OfferForm = {
  code: string
  name: string
  description: string
  /** The monthly price excluding tax, in euros. */
  price: string
  /** The VAT rate in percent. */
  vat: string
  unit: BillingUnit
  dataPlaneIds: string[]
  limits: Record<LimitKey, string>
  availability: Availability
  profile: Schemas.Offer
}

export type FormErrors = Partial<Record<FormField, string>>

export type OfferValues = {
  code: string
  name: string
  description: string | null
  priceMinor: number
  vatRateBp: number
  unit: BillingUnit
  dataPlaneIds: string[]
  limits: Limits
  availability: Availability
  profile: Schemas.Offer
}

export const PROFILE_OPTIONS: ReadonlyArray<{
  value: Schemas.Offer
  title: string
  detail: string
}> = [
  { value: 'free', title: 'Free', detail: 'Shared cluster, free size.' },
  { value: 'launch', title: 'Launch', detail: 'Shared cluster.' },
  {
    value: 'starter',
    title: 'Starter',
    detail: 'A dedicated cluster is built for each deployment.',
  },
]

const PROFILE_LABELS: Record<Schemas.Offer, string> = {
  free: 'Free',
  launch: 'Launch',
  starter: 'Starter',
  sandbox: 'Sandbox',
  standard: 'Standard',
  scale: 'Scale',
  private: 'Private',
}

export const profileLabel = (profile: Schemas.Offer): string => PROFILE_LABELS[profile]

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
  vat: DEFAULT_VAT_PERCENT,
  unit: 'per_deployment_month',
  dataPlaneIds: [],
  limits: blankLimits(),
  availability: 'available',
  profile: 'free',
})

export const formFromOffer = (offer: CatalogueOffer): OfferForm => ({
  code: offer.code,
  name: offer.name,
  description: offer.description ?? '',
  price: euroInput(offer.priceMinor),
  vat: percentInput(offer.vatRateBp),
  unit: offer.unit,
  dataPlaneIds: [...offer.dataPlaneIds],
  limits: {
    deployments: limitInput(offer.limits.deployments),
    users: limitInput(offer.limits.users),
    mcp_servers: limitInput(offer.limits.mcp_servers),
    policies: limitInput(offer.limits.policies),
    webhooks: limitInput(offer.limits.webhooks),
  },
  availability: offer.availability,
  profile: offer.profile,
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

  const vatRateBp = parsePercent(form.vat)
  if (vatRateBp === null) errors.vat = 'Enter a rate between 0 and 100, such as 20 or 5.5'

  const ownCluster = buildsItsCluster(form.profile)
  if (form.availability === 'available' && !ownCluster && form.dataPlaneIds.length === 0) {
    errors.data_planes = 'Pick at least one data plane, or hide the offer until you have'
  }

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

  if (Object.keys(errors).length || priceMinor === null || vatRateBp === null) return { errors }
  return {
    values: {
      code,
      name,
      description: description || null,
      priceMinor,
      vatRateBp,
      unit: form.unit,
      dataPlaneIds: ownCluster ? [] : form.dataPlaneIds,
      limits,
      availability: form.availability,
      profile: form.profile,
    },
  }
}

export const toCreateRequest = (values: OfferValues): Schemas.CreateOfferRequest => ({
  code: values.code,
  name: values.name,
  ...(values.description === null ? {} : { description: values.description }),
  price_minor: values.priceMinor,
  vat_rate_bp: values.vatRateBp,
  unit: values.unit,
  data_plane_ids: values.dataPlaneIds,
  limits: values.limits,
  availability: values.availability,
  profile: values.profile,
})

export const toUpdateRequest = (values: OfferValues): Schemas.UpdateOfferRequest => ({
  name: values.name,
  description: values.description,
  price_minor: values.priceMinor,
  vat_rate_bp: values.vatRateBp,
  data_plane_ids: values.dataPlaneIds,
  limits: values.limits,
  availability: values.availability,
})

export const priceChanged = (form: OfferForm, offer: CatalogueOffer | undefined) => {
  if (!offer) return false
  const minor = parseEuros(form.price)
  const rate = parsePercent(form.vat)
  return (
    (minor !== null && minor !== offer.priceMinor) || (rate !== null && rate !== offer.vatRateBp)
  )
}

const FIELD_HINTS: ReadonlyArray<readonly [FormField, string]> = [
  ['code', 'code'],
  ['name', 'name'],
  ['description', 'description'],
  ['price', 'price'],
  ['vat', 'vat'],
  ['data_planes', 'data plane'],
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
