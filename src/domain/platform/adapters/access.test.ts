import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'
import { toBuildRequest } from './build'
import { countByOrganisation, hostedAfter, hostedNotice, sameIds } from './access'

const acme = { id: 'a', name: 'Acme', slug: 'acme' }
const bolt = { id: 'b', name: 'Bolt', slug: 'bolt' }
const crux = { id: 'c', name: 'Crux', slug: 'crux' }
const shape = { node_type: 'DEV1-M', min_nodes: 1, max_nodes: 3, volume_gib: 100 }

const access = (
  allowed: Schemas.OrganisationSummary[],
  hosted_outside: Schemas.HostedOrganisation[] = []
): Schemas.DataPlaneAccessResponse => ({ allowed, hosted_outside })

describe('hosted notice', () => {
  it('names the organisation and counts its deployments', () => {
    expect(hostedNotice({ ...acme, deployments: 2 })).toBe(
      'Acme keeps 2 deployments on this plane. New deployments from Acme go to another plane.'
    )
    expect(hostedNotice({ ...acme, deployments: 1 })).toContain('keeps 1 deployment on')
  })
})

describe('same ids', () => {
  it('ignores order', () => {
    expect(sameIds(['a', 'b'], ['b', 'a'])).toBe(true)
    expect(sameIds(['a'], ['a', 'b'])).toBe(false)
    expect(sameIds(['a'], ['b'])).toBe(false)
  })
})

describe('hosted after the edit', () => {
  const counts = new Map([
    ['a', 2],
    ['b', 0],
  ])

  it('warns for a removed organisation that hosts deployments', () => {
    expect(hostedAfter(access([acme, bolt]), ['b'], counts, [])).toEqual([
      { ...acme, deployments: 2 },
    ])
  })

  it('keeps the organisations already outside that stay outside', () => {
    const current = access([acme], [{ ...crux, deployments: 3 }])
    expect(hostedAfter(current, ['a'], counts, [])).toEqual([{ ...crux, deployments: 3 }])
    expect(hostedAfter(current, ['a', 'c'], counts, [])).toEqual([])
  })

  it('sorts by name', () => {
    const current = access([bolt, acme], [{ ...crux, deployments: 3 }])
    expect(hostedAfter(current, ['b'], new Map([['a', 1]]), []).map((o) => o.name)).toEqual([
      'Acme',
      'Crux',
    ])
  })

  it('says nothing when the plane becomes open', () => {
    expect(hostedAfter(access([acme]), [], counts, [])).toEqual([])
  })

  it('warns for an organisation that hosts deployments when an open plane becomes restricted', () => {
    expect(hostedAfter(access([]), ['b'], counts, [acme, bolt, crux])).toEqual([
      { ...acme, deployments: 2 },
    ])
  })
})

describe('count by organisation', () => {
  it('counts the live deployments of each organisation', () => {
    const rows = [
      { organisation_id: 'a', status: 'running' },
      { organisation_id: 'a', status: 'running' },
      { organisation_id: 'a', status: 'deleted' },
      { organisation_id: 'b', status: 'running' },
    ] as Schemas.Deployment[]
    const counts = countByOrganisation(rows, (row) => row.status !== 'deleted')
    expect(counts.get('a')).toBe(2)
    expect(counts.get('b')).toBe(1)
  })
})

describe('build request organisations', () => {
  const base = { region: 'fr-par', maxDeployments: 5, shape }

  it('sends the list only when it is not empty', () => {
    expect(toBuildRequest({ ...base, organisationIds: [] })).not.toHaveProperty('organisation_ids')
    expect(toBuildRequest(base)).not.toHaveProperty('organisation_ids')
    expect(toBuildRequest({ ...base, organisationIds: ['a'] })).toMatchObject({
      organisation_ids: ['a'],
    })
  })
})
