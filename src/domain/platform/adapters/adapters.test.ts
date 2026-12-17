import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { collectAll, flattenPages, hasMorePages, needsNextPage, pagedTotal } from './cursor'
import {
  fleetCounts,
  placedOn,
  toFleetVersions,
  toPlacedDeployments,
  toPlatformDeployments,
} from './deployment'
import { canRemovePlane, refinePlane } from './dataplane'
import { applyDefault, applyOverride, overrideBody, setByLabel, toFlags } from './feature'
import { changedLimits, parseLimit, toLimitRows } from './limits'
import { PLAN_OPTIONS, currentPlan } from './plan'
import { quotaText, toQuotaRows } from './quota'
import { OFFER_ROWS, offerDisplayName, offerWrites, toOfferSwitches } from './offer'
import { toRelease } from './release'
import { signalTone, toSignal } from './signal'
import { toTenant } from './tenant'
import { toTrailEntry, toStaffAction } from './trail'
import { allAlreadyRequested, toUpgradeRequests, upgradeTone } from './upgrade'
import { toDataPlane } from '@/domain/shared/adapters/dataplane'

const tenantDto = (status: Schemas.OrganisationStatus) =>
  ({
    deployments: 3,
    members: 2,
    organisation: { id: 'o1', name: 'Acme', slug: 'acme', plan: 'Business', status },
  }) as unknown as Schemas.Tenant

const estateRow = (patch: Partial<Schemas.Deployment>, org = 'o1') =>
  ({
    deployment: {
      id: 'd1',
      name: 'acme-prod',
      status: 'successful',
      version: '0.9.2',
      offer: 'standard',
      dataplane_id: 'p1',
      resources: { cpu_millis: 500, memory_mib: 512, storage_gib: 10 },
      ...patch,
    },
    organisation: { id: org, name: 'Acme' },
    region: 'fr-par',
  }) as unknown as Schemas.EstateDeployment

describe('cursor', () => {
  it('follows next_cursor until absent', async () => {
    const seen: Array<string | undefined> = []
    const pages: Record<string, { data: number[]; next_cursor?: string | null }> = {
      start: { data: [1, 2], next_cursor: 'a' },
      a: { data: [3], next_cursor: 'b' },
      b: { data: [4], next_cursor: null },
    }
    const rows = await collectAll(async (cursor) => {
      seen.push(cursor)
      return pages[cursor ?? 'start']
    })
    expect(rows).toEqual([1, 2, 3, 4])
    expect(seen).toEqual([undefined, 'a', 'b'])
  })

  it('stops on a repeated cursor', async () => {
    const rows = await collectAll(async () => ({ data: [1], next_cursor: 'same' }))
    expect(rows).toEqual([1, 1])
  })

  it('flattens infinite pages and reports a one row lookahead total', () => {
    const pages = [
      { data: [1, 2], next_cursor: 'x' },
      { data: [3], next_cursor: null },
    ]
    expect(flattenPages(pages)).toEqual([1, 2, 3])
    expect(hasMorePages(pages)).toBe(false)
    expect(hasMorePages([pages[0]])).toBe(true)
    expect(pagedTotal(50, true)).toBe(51)
    expect(pagedTotal(50, false)).toBe(50)
  })

  it('asks for the next page only when the UI page is beyond the loaded rows', () => {
    expect(needsNextPage(5, 10, 50, true)).toBe(false)
    expect(needsNextPage(6, 10, 50, true)).toBe(true)
    expect(needsNextPage(6, 10, 50, false)).toBe(false)
  })
})

describe('tenant', () => {
  it('maps status and drops deleted', () => {
    expect(toTenant(tenantDto('Active'))).toMatchObject({ status: 'ok', statusLabel: 'Active' })
    expect(toTenant(tenantDto('Suspended'))).toMatchObject({
      status: 'er',
      statusLabel: 'Suspended',
    })
    expect(toTenant(tenantDto('Deleted'))).toBeNull()
  })
})

describe('offer', () => {
  it('names UI rows from API offers', () => {
    expect(offerDisplayName('sandbox')).toBe('Sandbox')
    expect(offerDisplayName('free')).toBe('Free')
    expect(offerDisplayName('launch')).toBe('Launch')
    expect(offerDisplayName('dev')).toBe('Dev')
    expect(offerDisplayName('starter')).toBe('Starter')
    expect(offerDisplayName('standard')).toBe('Business')
    expect(offerDisplayName('scale')).toBe('Enterprise')
    expect(offerDisplayName('private')).toBe('Enterprise')
    expect(offerDisplayName(null)).toBe('—')
  })

  const view = (offer: Schemas.Offer, effective: boolean) =>
    ({ offer, effective, plan_default: false }) as Schemas.TenantOfferView

  it('reads switches, private counts as Enterprise', () => {
    const views = [
      view('sandbox', true),
      view('free', true),
      view('standard', false),
      view('scale', false),
      view('private', true),
    ]
    expect(toOfferSwitches(views)).toEqual([true, true, false, true])
  })

  it('lists plan offers only and ignores the views of launch and starter', () => {
    expect(OFFER_ROWS.map((row) => row.name)).toEqual(['Sandbox', 'Free', 'Business', 'Enterprise'])
    expect(OFFER_ROWS[1]).toMatchObject({ name: 'Free', price: '€0' })
    const views = [view('launch', true), view('starter', true), view('sandbox', false)]
    expect(toOfferSwitches(views)).toEqual([false, false, false, false])
  })

  it('writes the matching API offer, closing private with Enterprise', () => {
    const views = [view('scale', true), view('private', true)]
    expect(offerWrites(views, 2, true)).toEqual([{ offer: 'standard', open: true }])
    expect(offerWrites(views, 3, false)).toEqual([
      { offer: 'scale', open: false },
      { offer: 'private', open: false },
    ])
    expect(offerWrites([view('scale', true)], 3, false)).toEqual([{ offer: 'scale', open: false }])
  })
})

describe('deployment', () => {
  const lookups = {
    planeName: (id: string | null | undefined) => (id ? `plane-${id}` : '—'),
    planOf: () => 'Business',
  }

  it('maps estate rows, drops deleted, falls back to the plan', () => {
    const rows = toPlatformDeployments(
      [
        estateRow({}),
        estateRow({ id: 'd2', status: 'deleted' }),
        estateRow({ id: 'd3', offer: null, status: 'failed' }),
      ],
      lookups
    )
    expect(rows).toHaveLength(2)
    expect(rows[0]).toMatchObject({
      offer: 'Business',
      dataPlane: 'plane-p1',
      status: 'ok',
      label: 'Running',
      version: '0.9.2',
    })
    expect(rows[1]).toMatchObject({ offer: 'Business', status: 'er' })
  })

  it('lists placed deployments with sizing, dashes when failed', () => {
    const placed = placedOn(
      [
        estateRow({}),
        estateRow({ id: 'd3', status: 'failed' }),
        estateRow({ id: 'd4', dataplane_id: 'other' }),
      ],
      'p1'
    )
    expect(placed).toHaveLength(2)
    expect(placed[0]).toMatchObject({ cpu: '0.5', memory: '0.5 GiB' })
    expect(placed[1]).toMatchObject({ cpu: '—', memory: '—' })
  })

  it('shapes placed rows from the data plane deployments, naming the organisation', () => {
    const rows = toPlacedDeployments(
      [
        estateRow({ organisation_id: 'o1' }).deployment,
        estateRow({ id: 'd3', status: 'failed', organisation_id: 'o1' }).deployment,
        estateRow({ id: 'd5', organisation_id: 'o2' }).deployment,
      ],
      (id) => (id === 'o1' ? 'Acme' : '')
    )
    expect(rows).toHaveLength(3)
    expect(rows[0]).toMatchObject({ id: 'd1', organisation: 'Acme', cpu: '0.5', memory: '0.5 GiB' })
    expect(rows[1]).toMatchObject({ cpu: '—', memory: '—' })
    expect(rows[2]).toMatchObject({ organisation: '—' })
  })

  it('offers removal only for a disabled or failed plane', () => {
    expect(canRemovePlane('disabled')).toBe(true)
    expect(canRemovePlane('failed')).toBe(true)
    expect(canRemovePlane('active')).toBe(false)
    expect(canRemovePlane('draining')).toBe(false)
    expect(canRemovePlane('provisioning')).toBe(false)
  })

  it('groups fleet versions newest first and counts', () => {
    const rows = toPlatformDeployments(
      [
        estateRow({ version: '0.9.1' }),
        estateRow({ id: 'a', version: '0.9.10' }),
        estateRow({ id: 'b', version: '0.9.2' }),
        estateRow({ id: 'c', version: '0.9.2', status: 'upgrading' }),
      ],
      lookups
    )
    expect(toFleetVersions(rows)).toEqual([
      { version: '0.9.10', deployments: 1 },
      { version: '0.9.2', deployments: 2 },
      { version: '0.9.1', deployments: 1 },
    ])
    expect(fleetCounts(rows)).toEqual({ total: 4, running: 3, upgrading: 1, failed: 0 })
  })
})

describe('data plane refinement', () => {
  const dto = {
    id: 'abcd1234',
    region: 'fr-par',
    status: 'active',
    capacity: { cpu_millis: 8000, memory_mib: 16384, storage_gib: 100 },
    allocation: { dedicated: { organisation_id: 'o1' } },
    last_seen_at: null,
  } as unknown as Schemas.DataPlane

  it('derives usage, count and owner from the estate', () => {
    const plane = toDataPlane(dto, Date.now())
    const refined = refinePlane(
      plane,
      dto.allocation,
      [
        estateRow({ dataplane_id: 'abcd1234' }),
        estateRow({ id: 'x', dataplane_id: 'abcd1234', status: 'deleted' }),
      ],
      new Map([['o1', 'Acme']])
    )
    expect(refined).toMatchObject({
      deployments: 1,
      cpu: [0.5, 8],
      memory: [0.5, 16],
      storage: [10, 100],
      owner: 'Acme',
    })
  })
})

describe('release', () => {
  const release = (patch: Partial<Schemas.ReleaseInUse>) =>
    ({
      id: { kind: 'ferriskey', version: '0.9.3' },
      created_at: '2026-11-30T18:02:00Z',
      notes: 'n',
      risk: 'none',
      status: 'available',
      steps_through: [],
      minimum_operator_version: null,
      deployments: 4,
      rollout: { percentage: 100, pilot_organisations: [], plans: null },
      ...patch,
    }) as unknown as Schemas.ReleaseInUse

  it('maps fields with dashes for empty values', () => {
    expect(toRelease(release({}))).toMatchObject({
      version: '0.9.3',
      upgradesFrom: '—',
      minOperator: '—',
      published: 'Nov 30',
      deployments: 4,
      status: 'available',
      risk: 'none',
      audience: 'Everyone',
      global: true,
    })
    expect(
      toRelease(
        release({
          status: 'upcoming',
          risk: 'config',
          rollout: { percentage: 0, pilot_organisations: [], plans: null },
        })
      )
    ).toMatchObject({ status: 'upcoming', risk: 'config', audience: 'Nobody yet', global: false })
    expect(
      toRelease(release({ steps_through: ['0.9.1', '0.9.2'], minimum_operator_version: '1.4.0' }))
    ).toMatchObject({ upgradesFrom: '0.9.1, 0.9.2', minOperator: '1.4.0' })
  })
})

describe('upgrade', () => {
  const action = (id: string, status: Schemas.ActionStatus, createdAt: string, target: unknown) =>
    ({
      id,
      status,
      payload: { data: { target_version: target } },
      metadata: { created_at: createdAt },
    }) as unknown as Schemas.Action

  it('maps action statuses', () => {
    expect(upgradeTone('Pending')).toEqual({ status: 'in', label: 'Queued' })
    expect(upgradeTone({ Leased: { until: 'x' } })).toEqual({
      status: 'in',
      label: 'Handed to Herald',
    })
    expect(upgradeTone({ Pulled: { agent_id: 'a', at: 'x' } })).toEqual({
      status: 'in',
      label: 'Handed to Herald',
    })
    expect(upgradeTone({ Published: { at: 'x' } })).toEqual({ status: 'ok', label: 'Done' })
    expect(
      upgradeTone({ Failed: { at: 'x', reason: 'r' as unknown as Schemas.ActionFailureReason } })
    ).toEqual({ status: 'er', label: 'Failed' })
  })

  it('flattens newest first and tolerates a missing target version', () => {
    const rows = toUpgradeRequests(
      [
        { dataplane_id: 'p1', actions: [action('a1', 'Pending', '2026-11-30T09:10:00Z', '1.4.2')] },
        {
          dataplane_id: 'p2',
          actions: [action('a2', { Published: { at: 'x' } }, '2026-12-01T09:02:00Z', undefined)],
        },
      ],
      (id) => `name-${id}`
    )
    expect(rows.map((r) => r.id)).toEqual(['a2', 'a1'])
    expect(rows[0]).toMatchObject({ dataPlane: 'name-p2', version: '—', requested: 'Dec 1 09:02' })
    expect(rows[1]).toMatchObject({ version: '1.4.2', label: 'Queued' })
  })

  it('detects an all already-requested answer', () => {
    const item = (already: boolean) => ({
      action_id: 'a',
      dataplane_id: 'p',
      already_requested: already,
    })
    expect(allAlreadyRequested([item(true), item(true)])).toBe(true)
    expect(allAlreadyRequested([item(true), item(false)])).toBe(false)
    expect(allAlreadyRequested([])).toBe(false)
  })
})

describe('trail', () => {
  const entry = (patch: Partial<Schemas.FleetAuditEntry>) =>
    ({
      id: 'e1',
      action: 'dataplane.drained',
      actor: { kind: 'operator', subject: 'abcdef0123456789' },
      target: { kind: 'data_plane', id: 'p1' },
      recorded_at: '2026-12-01T16:40:00Z',
      ...patch,
    }) as Schemas.FleetAuditEntry

  it('names the trail entry of a requested build', () => {
    const built = entry({ action: 'dataplane.build_requested' })
    expect(toTrailEntry(built, () => 'fr-par-1')).toMatchObject({
      icon: 'server',
      title: 'Operator abcdef01… requested the build of fr-par-1',
    })
  })

  it('names the trail entry of a requested reshape', () => {
    const reshaped = entry({ action: 'dataplane.reshape_requested' })
    expect(toTrailEntry(reshaped, () => 'fr-par-1')).toMatchObject({
      icon: 'server',
      title: 'Operator abcdef01… requested a new shape for fr-par-1',
    })
  })

  it('composes title, icon, time and detail', () => {
    const row = toTrailEntry(entry({}), () => 'de-fra-2')
    expect(row).toMatchObject({
      icon: 'server',
      title: 'Operator abcdef01… drained de-fra-2',
      detail: '',
      time: 'Dec 1 16:40',
    })
    expect(toTrailEntry(entry({ action: 'dataplane.credential_reissued' }), () => 'x').icon).toBe(
      'key'
    )
    expect(
      toTrailEntry(
        entry({ action: 'operator.granted', target: { kind: 'operator', subject: 'sub1' } }),
        () => 'x'
      ).icon
    ).toBe('user')
    const flag = toTrailEntry(
      entry({
        action: 'feature.default_changed',
        actor: { kind: 'system' },
        target: { kind: 'feature', key: 'agents' },
        change: { before: false, after: true },
      }),
      () => 'x'
    )
    expect(flag).toMatchObject({
      icon: 'flag',
      title: 'System changed the default of agents',
      detail: 'false → true',
    })
  })

  it('words every announcement action and shows the short id', () => {
    const target = { kind: 'announcement', id: '3f2a9c1b-0000-4000-8000-000000000000' } as const
    const title = (action: Schemas.FleetAuditAction) =>
      toTrailEntry(entry({ action, target }), () => 'x').title
    expect(title('announcement.created')).toBe('Operator abcdef01… created announcement 3f2a9c1b…')
    expect(title('announcement.updated')).toBe('Operator abcdef01… edited announcement 3f2a9c1b…')
    expect(title('announcement.published')).toBe(
      'Operator abcdef01… published announcement 3f2a9c1b…'
    )
    expect(title('announcement.scheduled')).toBe(
      'Operator abcdef01… scheduled announcement 3f2a9c1b…'
    )
    expect(title('announcement.unpublished')).toBe(
      'Operator abcdef01… unpublished announcement 3f2a9c1b…'
    )
    expect(title('announcement.image_set')).toBe(
      'Operator abcdef01… set the image of announcement 3f2a9c1b…'
    )
    expect(title('announcement.image_removed')).toBe(
      'Operator abcdef01… removed the image of announcement 3f2a9c1b…'
    )
    expect(title('announcement.deleted')).toBe('Operator abcdef01… deleted announcement 3f2a9c1b…')
    expect(toTrailEntry(entry({ action: 'announcement.created', target }), () => 'x').icon).toBe(
      'flag'
    )
  })

  it('words the location actions with what changed', () => {
    const set = toTrailEntry(
      entry({
        action: 'location.set',
        target: { kind: 'location', provider: 'scaleway', region: 'nl-ams' },
        change: {
          before: { open: true, max_clusters: 20 },
          after: { open: true, max_clusters: 15 },
        },
      }),
      () => 'x'
    )
    expect(set).toMatchObject({
      icon: 'server',
      title: 'Operator abcdef01… set location scaleway/nl-ams',
      detail: 'cap 20 → 15',
    })
    const removed = toTrailEntry(
      entry({
        action: 'location.removed',
        target: {
          kind: 'location',
          provider: 'ovh',
          region: 'GRA11',
        } as unknown as Schemas.FleetTarget,
        change: { before: { open: false, max_clusters: null }, after: null },
      }),
      () => 'x'
    )
    expect(removed).toMatchObject({
      title: 'Operator abcdef01… removed location ovh/GRA11',
      detail: 'was closed, no cap',
    })
    expect(
      toStaffAction(
        entry({
          action: 'location.set',
          target: { kind: 'location', provider: 'scaleway', region: 'fr-par' },
        }),
        () => 'x'
      ).what
    ).toBe('set location scaleway/fr-par')
  })

  it('builds a staff action line', () => {
    expect(
      toStaffAction(entry({ actor: { kind: 'api', client_id: 'cli' } }), () => 'de-fra-2')
    ).toEqual({ who: 'API client cli', what: 'drained de-fra-2', when: 'Dec 1' })
  })
})

describe('signal', () => {
  it('derives tone and plane', () => {
    expect(signalTone('backup.failed')).toBe('er')
    expect(signalTone('drill.overdue')).toBe('wa')
    const row = toSignal(
      {
        id: 's1',
        kind: 'dataplane.heartbeat_stale',
        message: 'p1 silent',
        opened_at: '2026-12-02T09:41:00Z',
        subject: { kind: 'dataplane', id: 'p1' },
      } as unknown as Schemas.Signal,
      (subject) => (subject.kind === 'dataplane' ? 'de-fra-1' : '')
    )
    expect(row).toEqual({
      id: 's1',
      tone: 'er',
      title: 'p1 silent',
      detail: 'Data plane silent · Dec 2 09:41',
      dataPlane: 'de-fra-1',
    })
  })
})

describe('feature flags', () => {
  const features = [
    { key: 'agents', description: 'MCP', enabled_by_default: false },
    { key: 'customer_cloud', description: 'CC', enabled_by_default: true },
  ] as unknown as Schemas.FeatureView[]
  const view = (key: Schemas.Feature, override: boolean | null) =>
    ({ key, override }) as unknown as Schemas.TenantFeatureView

  it('builds overrides from every tenant', () => {
    const flags = toFlags(features, [
      { tenantId: 't1', views: [view('agents', true), view('customer_cloud', null)] },
      { tenantId: 't2', views: [view('agents', false)] },
    ])
    expect(flags[0].overrides).toEqual({
      t1: { value: true, by: '—', at: '—' },
      t2: { value: false, by: '—', at: '—' },
    })
    expect(flags[1].overrides).toEqual({})
    expect(flags[1].defaultOn).toBe(true)
  })

  it('applies an override, removes it with null, and sets the default', () => {
    const flags = toFlags(features, [])
    const on = applyOverride(flags, 'agents', 't1', true)
    expect(on[0].overrides.t1.value).toBe(true)
    expect(flags[0].overrides.t1).toBeUndefined()
    expect(applyOverride(on, 'agents', 't1', null)[0].overrides.t1).toBeUndefined()
    expect(applyOverride(on, 'agents', 't1', undefined)[0].overrides.t1).toBeUndefined()
    expect(applyDefault(flags, 'agents', true)[0].defaultOn).toBe(true)
    expect(applyDefault(flags, 'agents', true)[1].defaultOn).toBe(true)
  })

  it('maps the tri-state to the request body and the set-by label', () => {
    expect(overrideBody('on')).toEqual({ enabled: true })
    expect(overrideBody('off')).toEqual({ enabled: false })
    expect(overrideBody('def')).toEqual({ enabled: null })
    expect(setByLabel({ value: true, by: '—', at: '—' })).toBe('—')
    expect(setByLabel({ value: true, by: 'Léa', at: 'Oct 1' })).toBe('Léa · Oct 1')
  })
})

describe('limits', () => {
  const view = (kind: Schemas.OrganisationQuotaKind, override: Schemas.Quota | null) =>
    ({
      kind,
      override,
      plan_default: { type: 'limited', max: 4 },
      held: 3,
    }) as unknown as Schemas.TenantOrganisationQuotaView

  it('shows overrides, plan default and usage, keeping the agents row', () => {
    const rows = toLimitRows([
      view('deployments', { type: 'limited', max: 6 }),
      view('members', null),
    ])
    expect(rows[0]).toEqual({
      key: 'deployments',
      label: 'Deployments',
      value: '6',
      sub: 'Plan default 4 · in use 3',
    })
    expect(rows[1].value).toBe('')
    expect(rows[2].key).toBe('agents')
  })

  it('parses inputs', () => {
    expect(parseLimit('')).toEqual({ ok: true, quota: null })
    expect(parseLimit(' 12 ')).toEqual({ ok: true, quota: { type: 'limited', max: 12 } })
    expect(parseLimit('Unlimited')).toEqual({ ok: true, quota: { type: 'unlimited' } })
    expect(parseLimit('-1')).toEqual({ ok: false })
    expect(parseLimit('abc')).toEqual({ ok: false })
  })

  it('lists only the changed API limits', () => {
    const rows = toLimitRows([
      view('deployments', { type: 'limited', max: 6 }),
      view('members', null),
    ])
    expect(changedLimits(rows, {})).toEqual([])
    expect(changedLimits(rows, { deployments: '6', members: '10', agents: '9' })).toEqual([
      'members',
    ])
    expect(changedLimits(rows, { deployments: '' })).toEqual(['deployments'])
  })
})

describe('deployment quotas', () => {
  const view = (patch: Partial<Schemas.TenantQuotaView>) =>
    ({
      kind: 'users',
      description: 'Users per deployment',
      enforced: true,
      defaults: [
        { offer: 'free', quota: { type: 'limited', max: 5 } },
        { offer: 'scale', quota: { type: 'unlimited' } },
      ],
      override: null,
      ...patch,
    }) as Schemas.TenantQuotaView

  it('writes quota text', () => {
    expect(quotaText({ type: 'limited', max: 7 })).toBe('7')
    expect(quotaText({ type: 'unlimited' })).toBe('Unlimited')
  })

  it('lists defaults and the override input value', () => {
    const [none, over, off] = toQuotaRows([
      view({}),
      view({ kind: 'webhooks', override: { type: 'limited', max: 9 } }),
      view({ kind: 'policies', enforced: false, override: { type: 'unlimited' } }),
    ])
    expect(none).toEqual({
      kind: 'users',
      description: 'Users per deployment',
      enforced: true,
      defaults: 'free 5 · scale Unlimited',
      value: '',
    })
    expect(over.value).toBe('9')
    expect(off.value).toBe('Unlimited')
    expect(off.enforced).toBe(false)
  })

  it('parses the same inputs as organisation limits', () => {
    expect(parseLimit('')).toEqual({ ok: true, quota: null })
    expect(parseLimit('unlimited')).toEqual({ ok: true, quota: { type: 'unlimited' } })
    expect(parseLimit('3')).toEqual({ ok: true, quota: { type: 'limited', max: 3 } })
    expect(parseLimit('-2')).toEqual({ ok: false })
    expect(parseLimit('1.5')).toEqual({ ok: false })
  })
})

describe('plan', () => {
  it('offers the four plans', () => {
    expect(PLAN_OPTIONS.map((o) => o.value)).toEqual(['free', 'starter', 'business', 'enterprise'])
  })

  it('preselects the current plan, none when unknown', () => {
    expect(currentPlan('Business')).toBe('business')
    expect(currentPlan('Legacy')).toBeUndefined()
  })
})
