import type { Schemas } from '@/api/api.client'

export type LimitKey = 'deployments' | 'members' | 'agents'

export type LimitRow = { key: LimitKey; label: string; value: string; sub: string }

const LABELS: Record<Schemas.OrganisationQuotaKind, string> = {
  deployments: 'Deployments',
  members: 'Members',
}

const quotaText = (quota: Schemas.Quota): string =>
  quota.type === 'limited' ? String(quota.max) : 'Unlimited'

export const AGENTS_LIMIT: LimitRow = {
  key: 'agents',
  label: 'Agents per deployment',
  value: '',
  sub: 'Plan default 3',
}

export const toLimitRows = (
  views: ReadonlyArray<Schemas.TenantOrganisationQuotaView>
): LimitRow[] => [
  ...views.map((view) => ({
    key: view.kind,
    label: LABELS[view.kind],
    value: view.override ? quotaText(view.override) : '',
    sub: `Plan default ${quotaText(view.plan_default)} · in use ${view.held}`,
  })),
  AGENTS_LIMIT,
]

export type LimitInput = { ok: true; quota: Schemas.Quota | null } | { ok: false }

export function parseLimit(raw: string): LimitInput {
  const text = raw.trim()
  if (!text) return { ok: true, quota: null }
  if (text.toLowerCase() === 'unlimited') return { ok: true, quota: { type: 'unlimited' } }
  if (!/^\d+$/.test(text)) return { ok: false }
  return { ok: true, quota: { type: 'limited', max: Number.parseInt(text, 10) } }
}

export const changedLimits = (
  rows: ReadonlyArray<LimitRow>,
  values: Readonly<Record<string, string>>
): LimitKey[] =>
  rows.flatMap((row) =>
    row.key !== 'agents' && (values[row.key] ?? row.value).trim() !== row.value ? [row.key] : []
  )
