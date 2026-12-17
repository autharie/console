import { describe, expect, it } from 'vitest'

import { ApiError } from '@/api/api-error'
import { buildRefusal, toBuildRequest, validateBuild } from './build'

const shape = { node_type: 'DEV1-M', min_nodes: 1, max_nodes: 3, volume_gib: 100 }

describe('build form', () => {
  it('refuses an empty region', () => {
    expect(validateBuild({ region: '  ', limit: '5' })).toEqual({
      errors: { region: 'Choose a location' },
    })
  })

  it.each(['', '0', '-1', '1.5', 'abc', '1e2'])('refuses the limit %j', (limit) => {
    expect(validateBuild({ region: 'fr-par', limit })).toEqual({
      errors: { limit: 'Enter a whole number, at least 1' },
    })
  })

  it('reports both errors at once', () => {
    const result = validateBuild({ region: '', limit: '' })
    expect('errors' in result && Object.keys(result.errors)).toEqual(['region', 'limit'])
  })

  it('trims the region and reads the limit', () => {
    expect(validateBuild({ region: ' fr-par ', limit: ' 12 ' })).toEqual({
      values: { region: 'fr-par', maxDeployments: 12 },
    })
  })

  it('maps the values to a Launch build request', () => {
    expect(toBuildRequest({ region: 'fr-par', maxDeployments: 12, shape })).toEqual({
      blueprint: 'launch',
      region: 'fr-par',
      max_deployments: 12,
      shape,
    })
  })

  it('reads a refusal about the location', () => {
    expect(buildRefusal(new ApiError(422, 'E_REGION_NOT_BUILDABLE', 'x'))).toBe(
      'This location is closed or unknown. Open it in Locations, or choose another one.'
    )
    expect(buildRefusal(new ApiError(409, 'E_OFFER_OUT_OF_STOCK', 'x'))).toBe(
      'This location is full. Raise its cap in Locations, or choose another one.'
    )
    expect(buildRefusal(new ApiError(409, 'E_FLEET_CAP_REACHED', 'x'))).toBeNull()
    expect(buildRefusal(new Error('x'))).toBeNull()
  })
})
