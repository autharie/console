import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import {
  hostingText,
  maintenanceText,
  networkText,
  restoreText,
  toDeploymentDetail,
} from './deployment-detail'

const deployment = (patch: Partial<Schemas.Deployment> = {}) =>
  ({
    id: 'd1',
    organisation_id: 'o1',
    name: 'acme-prod',
    kind: 'ferriskey',
    version: '0.9.2',
    status: 'successful',
    environment: 'production',
    namespace: 'production-acme-prod-d1',
    resources: { cpu_millis: 500, memory_mib: 1536, storage_gib: 10 },
    created_by: 'u1',
    created_at: '2026-12-01T09:30:00Z',
    updated_at: '2026-12-01T09:30:00Z',
    deployed_at: '2026-12-01T09:42:00Z',
    auto_upgrade: 'patch',
    network_access: { kind: 'open' },
    log_shipping_enabled: false,
    iam_settings: {},
    distribution: 'shared',
    topology: { replicas: 2, database_instances: 1 },
    offer: 'dev',
    dataplane_id: 'p1',
    ...patch,
  }) as unknown as Schemas.Deployment

const row = (patch: Partial<Schemas.Deployment> = {}) =>
  ({
    deployment: deployment(patch),
    organisation: { id: 'o1', name: 'Acme' },
    region: 'fr-par',
  }) as Schemas.EstateDeployment

const lookups = { planeName: (id: string | null | undefined) => (id === 'p1' ? 'plane-1' : '—') }

describe('deployment detail', () => {
  it('reads what the estate row carries', () => {
    const detail = toDeploymentDetail(row(), lookups)
    expect(detail).toMatchObject({
      name: 'acme-prod',
      label: 'Running',
      organisation: 'Acme',
      dataPlaneId: 'p1',
      dataPlane: 'plane-1',
      region: 'fr-par',
      kind: 'FerrisKey',
      environment: 'Production',
      hosting: 'Autharie cloud',
      created: 'Dec 1 09:30 UTC',
      deployed: 'Dec 1 09:42 UTC',
      cpu: '0.5 vCPU',
      memory: '1.5 GiB',
      storage: '10 GiB',
      replicas: '2',
      autoUpgrade: 'Patch releases',
      maintenance: 'None',
      network: 'Open to everyone',
      logShipping: 'Off',
      lastRestore: 'Never drilled',
      restoredFrom: '—',
      failure: null,
    })
  })

  it('shows the failure reason only on a failed deployment', () => {
    expect(
      toDeploymentDetail(row({ status: 'failed', failure_reason: 'no room' }), lookups)?.failure
    ).toBe('no room')
    expect(toDeploymentDetail(row({ failure_reason: 'stale' }), lookups)?.failure).toBeNull()
  })

  it('has no detail for a deleted deployment', () => {
    expect(toDeploymentDetail(row({ status: 'deleted' }), lookups)).toBeNull()
  })

  it('says a deployment not yet placed has no data plane', () => {
    const detail = toDeploymentDetail(row({ dataplane_id: undefined }), lookups)
    expect(detail?.dataPlaneId).toBeNull()
    expect(detail?.dataPlane).toBe('—')
  })

  it('describes a customer cloud by its nodes', () => {
    const distribution = {
      customer_cloud: {
        credential_id: 'c1',
        profile: { node_type: 'DEV1-M', min_nodes: 1, max_nodes: 3 },
      },
    } as unknown as Schemas.Distribution
    expect(hostingText(distribution)).toBe('Customer cloud · DEV1-M × 1–3')
    expect(hostingText('self_hosted')).toBe('Self-hosted')
  })

  it('writes the maintenance window in its own zone', () => {
    expect(
      maintenanceText({ day: 'Sun', start: '03:00', duration: 120, timezone: 'Europe/Paris' })
    ).toBe('Sun 03:00 for 2h 0m (Europe/Paris)')
  })

  it('lists the ranges a restricted deployment answers', () => {
    expect(networkText({ kind: 'restricted', allowed: ['10.0.0.0/8', '1.2.3.4/32'] })).toBe(
      'Restricted to 10.0.0.0/8, 1.2.3.4/32'
    )
  })

  it('gives the drill time with the last verified restore', () => {
    expect(restoreText('2026-12-10T02:00:00Z', 95)).toBe('Dec 10 02:00 UTC · restored in 1m')
    expect(restoreText('2026-12-10T02:00:00Z', null)).toBe('Dec 10 02:00 UTC')
  })
})
