import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { detailOf, egressIpOf, refetchMs } from './detail'

const view = { status: 'in_progress' } as Schemas.DeploymentView

describe('deployment detail', () => {
  it('keeps the egress address when the API returns one', () => {
    expect(detailOf({ data: view, egress_address: '203.0.113.7' }).egressAddress).toBe(
      '203.0.113.7'
    )
  })

  it('has no egress address when the API omits it or sends null', () => {
    expect(detailOf({ data: view }).egressAddress).toBeNull()
    expect(detailOf({ data: view, egress_address: null }).egressAddress).toBeNull()
  })

  it('shows the egress IP only when it is a non-empty string', () => {
    expect(egressIpOf('203.0.113.7')).toBe('203.0.113.7')
    expect(egressIpOf(null)).toBeNull()
    expect(egressIpOf(undefined)).toBeNull()
    expect(egressIpOf('')).toBeNull()
    expect(egressIpOf('  ')).toBeNull()
  })

  it('has no provisioning when the API omits it', () => {
    expect(detailOf({ data: view }).provisioning).toBeNull()
  })

  it('polls every 5 seconds while a cluster is being built', () => {
    const detail = detailOf({
      data: { ...view, status: 'successful' } as Schemas.DeploymentView,
      provisioning: { status: 'provisioning' },
    })
    expect(refetchMs(detail)).toBe(5000)
  })

  it('keeps the status polling otherwise', () => {
    expect(refetchMs(undefined)).toBe(false)
    expect(refetchMs(detailOf({ data: view }))).toBe(3000)
    expect(
      refetchMs(
        detailOf({
          data: { ...view, status: 'successful' } as Schemas.DeploymentView,
          provisioning: { status: 'failed' },
        })
      )
    ).toBe(false)
  })
})
