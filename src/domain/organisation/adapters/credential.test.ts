import { describe, expect, it } from 'vitest'

import { connectableProviders, scalewayRequest, toCredential } from './credential'

describe('credential adapter', () => {
  it('maps a credential with a relative last check', () => {
    const now = Date.parse('2026-12-02T10:00:00Z')
    expect(
      toCredential(
        {
          id: 'c1',
          label: 'acme',
          provider: 'scaleway',
          scope_checked_at: '2026-12-02T09:55:00Z',
          created_at: '2026-03-04T08:00:00Z',
        },
        now
      )
    ).toEqual({
      id: 'c1',
      name: 'acme',
      provider: 'SCW',
      region: '—',
      lastChecked: '5 min ago',
      created: 'Mar 4, 2026',
    })
  })

  it('serialises the scaleway secret as the JSON the API expects', () => {
    const request = scalewayRequest({ label: ' acme ', ak: 'AK', sk: 'SK', pid: 'P', oid: 'O' })
    expect(request.provider).toBe('scaleway')
    expect(request.label).toBe('acme')
    expect(JSON.parse(request.secret)).toEqual({
      access_key: 'AK',
      secret_key: 'SK',
      project_id: 'P',
      organization_id: 'O',
    })
  })

  it('translates provider codes', () => {
    expect(connectableProviders(['scaleway'])).toEqual(['SCW'])
    expect(connectableProviders([])).toEqual([])
  })
})
