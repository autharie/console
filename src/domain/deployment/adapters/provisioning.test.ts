import { describe, expect, it } from 'vitest'

import { provisioningNotice } from './provisioning'

const WAIT = 'This takes several minutes. The page refreshes by itself.'

describe('provisioning notice', () => {
  it('shows nothing when there is no provisioning, or when it is ready', () => {
    expect(provisioningNotice(null)).toBeNull()
    expect(provisioningNotice(undefined)).toBeNull()
    expect(provisioningNotice({ status: 'ready' })).toBeNull()
  })

  it('names each step of a cluster being built', () => {
    const title = (step: 'creating_infrastructure' | 'installing_data_plane' | 'setting_up_iam') =>
      provisioningNotice({ status: 'provisioning', step })
    expect(title('creating_infrastructure')).toEqual({
      tone: 'progress',
      title: 'Creating the cluster',
      detail: WAIT,
    })
    expect(title('installing_data_plane')?.title).toBe('Installing the data plane')
    expect(title('setting_up_iam')?.title).toBe('Starting the identity service')
  })

  it('falls back to a generic title when the step is missing', () => {
    expect(provisioningNotice({ status: 'provisioning' })).toEqual({
      tone: 'progress',
      title: 'Preparing the cluster',
      detail: WAIT,
    })
    expect(provisioningNotice({ status: 'provisioning', step: null })?.title).toBe(
      'Preparing the cluster'
    )
  })

  it('carries the failure reason of a cluster that could not be built', () => {
    expect(provisioningNotice({ status: 'failed', failure_reason: 'Quota exceeded' })).toEqual({
      tone: 'failed',
      title: 'The cluster could not be built',
      detail: 'Quota exceeded',
    })
    expect(provisioningNotice({ status: 'failed' })?.detail).toBeNull()
  })
})
