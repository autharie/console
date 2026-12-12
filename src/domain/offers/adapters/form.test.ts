import { describe, expect, it } from 'vitest'

import type { CatalogueOffer } from '../types'
import {
  emptyForm,
  fieldOfError,
  formFromOffer,
  PROFILE_OPTIONS,
  priceChanged,
  profileLabel,
  toCreateRequest,
  toUpdateRequest,
  validateForm,
  type OfferForm,
} from './form'
import { noLimits } from './limits'

const offer: CatalogueOffer = {
  code: 'pro',
  name: 'Pro',
  description: 'For teams',
  priceMinor: 4900,
  vatRateBp: 2000,
  priceIncludingTaxMinor: 5880,
  unit: 'per_deployment_month',
  dataPlaneIds: ['plane-1'],
  valid: true,
  limits: { ...noLimits(), users: 10 },
  profile: 'standard',
  availability: 'hidden',
  legacy: false,
  subscriptions: 2,
}

const filled = (patch: Partial<OfferForm> = {}): OfferForm => ({
  ...emptyForm(),
  code: 'pro',
  name: 'Pro',
  price: '49',
  dataPlaneIds: ['plane-1'],
  ...patch,
})

describe('offer form', () => {
  it('round-trips an offer through the form', () => {
    const form = formFromOffer(offer)
    expect(form).toMatchObject({ price: '49.00', description: 'For teams', availability: 'hidden' })
    expect(form.limits.users).toBe('10')
    const result = validateForm(form, 'edit')
    expect(result).toEqual({
      values: {
        code: 'pro',
        name: 'Pro',
        description: 'For teams',
        priceMinor: 4900,
        vatRateBp: 2000,
        unit: 'per_deployment_month',
        dataPlaneIds: ['plane-1'],
        limits: offer.limits,
        availability: 'hidden',
        profile: 'standard',
      },
    })
  })

  it('treats empty limits as no limit and a blank description as none', () => {
    const result = validateForm(filled({ description: '  ' }), 'create')
    expect(result).toMatchObject({ values: { description: null, limits: noLimits() } })
  })

  it('refuses an empty form field by field', () => {
    const result = validateForm(emptyForm(), 'create')
    expect('errors' in result && Object.keys(result.errors).sort()).toEqual([
      'code',
      'data_planes',
      'name',
      'price',
    ])
  })

  it('validates length, code, price and limits like the server', () => {
    const result = validateForm(
      filled({
        name: 'x'.repeat(101),
        description: 'y'.repeat(501),
        code: 'Bad_Code',
        price: '-1',
        limits: { ...emptyForm().limits, users: '1.5', webhooks: '-2' },
      }),
      'create'
    )
    expect('errors' in result && Object.keys(result.errors).sort()).toEqual([
      'code',
      'description',
      'name',
      'price',
      'users',
      'webhooks',
    ])
  })

  it('does not validate the code on edit', () => {
    expect(validateForm(filled({ code: '' }), 'edit')).toHaveProperty('values')
  })

  it('accepts a free offer', () => {
    expect(validateForm(filled({ price: '0' }), 'create')).toMatchObject({
      values: { priceMinor: 0 },
    })
  })

  it('builds a create request with the VAT rate, the unit and the profile', () => {
    const result = validateForm(filled({ description: 'Hi' }), 'create')
    if (!('values' in result)) throw new Error('invalid')
    const request = toCreateRequest(result.values)
    expect(request).toEqual({
      code: 'pro',
      name: 'Pro',
      description: 'Hi',
      price_minor: 4900,
      vat_rate_bp: 2000,
      unit: 'per_deployment_month',
      data_plane_ids: ['plane-1'],
      limits: noLimits(),
      availability: 'available',
      profile: 'free',
    })
  })

  it('omits an empty description on create', () => {
    const result = validateForm(filled(), 'create')
    if (!('values' in result)) throw new Error('invalid')
    expect('description' in toCreateRequest(result.values)).toBe(false)
  })

  it('builds an update request that never carries code, profile or unit and clears the description', () => {
    const result = validateForm(filled(), 'edit')
    if (!('values' in result)) throw new Error('invalid')
    const request = toUpdateRequest(result.values)
    expect(request).toEqual({
      name: 'Pro',
      description: null,
      price_minor: 4900,
      vat_rate_bp: 2000,
      data_plane_ids: ['plane-1'],
      limits: noLimits(),
      availability: 'available',
    })
    for (const key of ['code', 'profile', 'unit']) expect(Object.keys(request)).not.toContain(key)
  })

  it('refuses an available offer without a data plane, and lets a hidden one wait', () => {
    const available = validateForm(filled({ dataPlaneIds: [] }), 'create')
    expect('errors' in available && available.errors.data_planes).toMatch(/data plane/)

    const hidden = validateForm(filled({ dataPlaneIds: [], availability: 'hidden' }), 'create')
    expect(hidden).toMatchObject({ values: { dataPlaneIds: [], availability: 'hidden' } })
  })

  it('detects a price change', () => {
    expect(priceChanged(filled({ price: '49.00' }), offer)).toBe(false)
    expect(priceChanged(filled({ price: '50' }), offer)).toBe(true)
    expect(priceChanged(filled({ vat: '10' }), offer)).toBe(true)
    expect(priceChanged(filled({ price: 'abc' }), offer)).toBe(false)
    expect(priceChanged(filled({ price: '50' }), undefined)).toBe(false)
  })

  it('finds the field a server message names', () => {
    expect(fieldOfError('name: must be 1 to 100 characters')).toBe('name')
    expect(fieldOfError('price must not be negative')).toBe('price')
    expect(fieldOfError('invalid field `mcp_servers`')).toBe('mcp_servers')
    expect(fieldOfError('Request failed (400)')).toBeNull()
  })
})

describe('offer profile', () => {
  it('offers free, launch and starter in that order', () => {
    expect(PROFILE_OPTIONS.map((option) => option.value)).toEqual(['free', 'launch', 'starter'])
  })

  it('labels every profile', () => {
    expect(profileLabel('free')).toBe('Free')
    expect(profileLabel('launch')).toBe('Launch')
    expect(profileLabel('starter')).toBe('Starter')
    expect(profileLabel('sandbox')).toBe('Sandbox')
    expect(profileLabel('standard')).toBe('Standard')
    expect(profileLabel('scale')).toBe('Scale')
    expect(profileLabel('private')).toBe('Private')
  })

  it('starts a new form on the free profile and takes the profile of an offer', () => {
    expect(emptyForm().profile).toBe('free')
    expect(formFromOffer(offer).profile).toBe('standard')
  })

  it('accepts an available starter form with no data plane and sends an empty list', () => {
    const result = validateForm(filled({ profile: 'starter', dataPlaneIds: [] }), 'create')
    if (!('values' in result)) throw new Error('invalid')
    expect(toCreateRequest(result.values)).toMatchObject({
      profile: 'starter',
      data_plane_ids: [],
    })
  })

  it('drops the data planes a starter form held', () => {
    const result = validateForm(filled({ profile: 'starter', dataPlaneIds: ['plane-1'] }), 'edit')
    expect(result).toMatchObject({ values: { dataPlaneIds: [] } })
  })

  it.each(['free', 'launch'] as const)(
    'refuses an available %s form with no data plane',
    (profile) => {
      const result = validateForm(filled({ profile, dataPlaneIds: [] }), 'create')
      expect('errors' in result && Object.keys(result.errors)).toEqual(['data_planes'])
    }
  )

  it('accepts a hidden launch form with no data plane', () => {
    expect(
      validateForm(
        filled({ profile: 'launch', dataPlaneIds: [], availability: 'hidden' }),
        'create'
      )
    ).toHaveProperty('values')
  })
})
