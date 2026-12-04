import type { Schemas } from '@/api/api.client'

export type QuotaRow = {
  kind: Schemas.QuotaKind
  description: string
  enforced: boolean
  defaults: string
  value: string
}

export const quotaText = (quota: Schemas.Quota): string =>
  quota.type === 'limited' ? String(quota.max) : 'Unlimited'

export const toQuotaRows = (views: ReadonlyArray<Schemas.TenantQuotaView>): QuotaRow[] =>
  views.map((view) => ({
    kind: view.kind,
    description: view.description,
    enforced: view.enforced,
    defaults: view.defaults.map((d) => `${d.offer} ${quotaText(d.quota)}`).join(' · '),
    value: view.override ? quotaText(view.override) : '',
  }))
