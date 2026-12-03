import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/auth', () => ({ getAccessToken: vi.fn() }))

import { deploymentKeys } from './deployment.api'

describe('snapshot request marker', () => {
  it('lives outside the state prefix', () => {
    const key = deploymentKeys.snapshotRequests('d1')
    const state = deploymentKeys.state('d1')
    expect(key.slice(0, state.length)).not.toEqual([...state])
  })

  it('survives every invalidation of the state prefix', async () => {
    const client = new QueryClient()
    const key = deploymentKeys.snapshotRequests('d1')
    client.setQueryData<number[]>(key, [1234])
    await client.invalidateQueries({ queryKey: deploymentKeys.state('d1') })
    await client.invalidateQueries({ queryKey: [...deploymentKeys.all, 'state'] })
    expect(client.getQueryData(key)).toEqual([1234])
    expect(client.getQueryState(key)?.isInvalidated).toBe(false)
  })
})
