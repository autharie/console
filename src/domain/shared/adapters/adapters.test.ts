import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { toDataPlane } from './dataplane'
import { toDeployment, toDeployments } from './deployment'
import { formatAgo, formatShortDate } from './date'
import { toMember } from './member'
import { initialsOf, toOrganisation } from './organisation'
import { hasPermission, toPermissionMask } from './permissions'
import { toRealms } from './realm'

const baseDeployment = {
  created_at: '2026-03-01T10:00:00Z',
  updated_at: '2026-03-01T10:00:00Z',
  id: 'd1',
  organisation_id: 'o1',
  name: 'acme-prod',
  status: 'successful',
  version: '0.9.1',
  offer: 'standard',
  distribution: 'shared',
} as unknown as Schemas.DeploymentView

describe('deployment adapter', () => {
  it('maps status tones', () => {
    expect(toDeployment({ ...baseDeployment, status: 'pending' })).toMatchObject({
      status: 'in',
      label: 'Provisioning',
    })
    expect(toDeployment(baseDeployment)).toMatchObject({ status: 'ok', label: 'Running' })
    expect(toDeployment({ ...baseDeployment, status: 'upgrade_required' })).toMatchObject({
      status: 'wa',
      label: 'Upgrade required',
    })
  })

  it('shows a running deployment as unreachable only when the API says so', () => {
    const since = '2026-03-02T10:00:00Z'
    const unreachable = toDeployment({ ...baseDeployment, unreachable_since: since })
    expect(unreachable).toMatchObject({
      status: 'er',
      label: 'Unreachable',
      unreachableSince: since,
    })
    expect(unreachable?.failure).toBeUndefined()
    expect(toDeployment({ ...baseDeployment, unreachable_since: null })).toMatchObject({
      status: 'ok',
      label: 'Running',
    })
    expect(toDeployment(baseDeployment)).toMatchObject({ status: 'ok', label: 'Running' })
    expect(toDeployment(baseDeployment)?.unreachableSince).toBeUndefined()
  })

  it('keeps the failure reason only for failed rows', () => {
    const failed = { ...baseDeployment, status: 'failed', failure_reason: 'no storage' }
    expect(toDeployment(failed as Schemas.DeploymentView)?.failure).toBe('no storage')
    expect(toDeployment({ ...baseDeployment, failure_reason: 'old' })?.failure).toBeUndefined()
  })

  it('drops deleted rows and capitalises the offer', () => {
    expect(toDeployments([baseDeployment, { ...baseDeployment, status: 'deleted' }])).toHaveLength(
      1
    )
    expect(toDeployment(baseDeployment)?.plan).toBe('Standard')
    expect(toDeployment(baseDeployment)?.updated).toBe('Mar 1')
  })
})

describe('organisation adapter', () => {
  it('derives initials and ref', () => {
    expect(initialsOf('Acme Santé Labs')).toBe('AS')
    const org = toOrganisation({
      id: '7c1d2f40-3a5b-4e8c-9b61-0a2f5d8e1c01',
      name: 'Acme',
      plan: 'Free',
    } as Schemas.Organisation)
    expect(org.initials).toBe('A')
    expect(org.ref).toMatch(/^org_/)
  })
})

describe('member adapter', () => {
  const dto = {
    user_id: 'u1',
    name: 'Ada',
    email: 'ada@x.io',
    joined_at: '2026-12-01T00:00:00Z',
    roles: [{ id: 'r1', name: 'Dev' }],
  } as unknown as Schemas.Member

  it('labels owner, roles and no role', () => {
    expect(toMember(dto, 'u1').role).toBe('Owner')
    expect(toMember(dto, 'u2')).toMatchObject({ role: 'Dev', roleIds: ['r1'], since: 'Dec 1' })
    expect(toMember({ ...dto, roles: [] }, 'u2').role).toBe('No role')
  })
})

describe('realm adapter', () => {
  it('derives ids from deployment and name', () => {
    const [a, b] = toRealms('d1', ['master', 'autharie'])
    expect(a?.id).not.toBe(b?.id)
    expect(toRealms('d1', ['master'])[0]?.id).toBe(a?.id)
  })
})

describe('data plane adapter', () => {
  const now = Date.parse('2026-12-03T10:10:00Z')
  const plane = {
    id: 'abcd1234',
    region: 'fr-par',
    status: 'active',
    allocation: 'shared',
    last_seen_at: '2026-12-03T10:09:50Z',
    capacity: { cpu_millis: 64000, memory_mib: 131072, storage_gib: 2000 },
  } as Schemas.DataPlane

  it('maps ready and degraded', () => {
    expect(toDataPlane(plane, now)).toMatchObject({
      status: 'ok',
      label: 'Ready',
      lastSeen: '10 s ago',
    })
    expect(toDataPlane({ ...plane, last_seen_at: '2026-12-03T09:00:00Z' }, now).label).toBe(
      'Degraded'
    )
  })

  it('offers a reshape to a shaped plane that is active or draining with nothing pending', () => {
    const shape = { node_type: 'DEV1-M', min_nodes: 1, max_nodes: 3, volume_gib: 100 }
    const shaped = { ...plane, shape }
    expect(toDataPlane(shaped, now)).toMatchObject({ reshapable: true, shape })
    expect(toDataPlane({ ...shaped, status: 'draining' }, now).reshapable).toBe(true)
    expect(toDataPlane({ ...shaped, status: 'disabled' }, now).reshapable).toBe(false)
    expect(toDataPlane({ ...shaped, status: 'provisioning' }, now).reshapable).toBe(false)
    expect(toDataPlane({ ...shaped, pending_shape: shape }, now)).toMatchObject({
      reshapable: false,
      pendingShape: shape,
    })
    expect(toDataPlane(plane, now)).toMatchObject({ reshapable: false, shape: null })
  })

  it('flags a shared plane', () => {
    expect(toDataPlane({ ...plane, allocation: 'shared' }, now).shared).toBe(true)
    expect(toDataPlane({ ...plane, allocation: { dedicated: 'x' } as never }, now).shared).toBe(
      false
    )
  })

  it('derives name and capacity', () => {
    expect(toDataPlane(plane, now)).toMatchObject({
      name: 'fr-par-abcd',
      cpu: [0, 64],
      memory: [0, 128],
      owner: 'Autharie',
    })
  })

  it('reads a provisioning plane with a blueprint as building a cluster', () => {
    const built = { ...plane, status: 'provisioning', blueprint: 'launch' } as Schemas.DataPlane
    expect(toDataPlane(built, now)).toMatchObject({ status: 'in', label: 'Building cluster' })
  })

  it('keeps waiting for the first report on a provisioning plane without a blueprint', () => {
    const waiting = { ...plane, status: 'provisioning', blueprint: null } as Schemas.DataPlane
    expect(toDataPlane(waiting, now).label).toBe('Waiting for first report')
  })

  it('names the owner of each allocation', () => {
    const owner = (allocation: Schemas.DataPlaneAllocation) =>
      toDataPlane({ ...plane, allocation }, now).owner
    expect(owner({ exclusive: { deployment_id: 'd1', organisation_id: 'o1' } })).toBe(
      'One deployment'
    )
    expect(owner({ dedicated: { organisation_id: 'o1' } })).toBe('Dedicated')
    expect(
      owner({ customer: { credential_id: 'c1', deployment_id: 'd1', organisation_id: 'o1' } })
    ).toBe('Customer')
  })
})

describe('dates and permissions', () => {
  it('formats', () => {
    expect(formatShortDate('nope')).toBe('—')
    expect(formatAgo(null, 0)).toBe('never')
  })

  it('treats administrator as all rights', () => {
    expect(hasPermission(toPermissionMask(2 ** 63), 1n << 5n)).toBe(true)
    expect(hasPermission(toPermissionMask(1), 1n << 5n)).toBe(false)
    expect(hasPermission(toPermissionMask(33), 1n << 5n)).toBe(true)
  })
})
