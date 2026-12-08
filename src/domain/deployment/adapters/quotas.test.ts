import { describe, expect, it } from 'vitest'

import type { Schemas } from '@/api/api.client'

import { quotaItems } from './quotas'

const quota = (kind: Schemas.QuotaKind, q: Schemas.Quota): Schemas.DeploymentQuotaView => ({
  kind,
  quota: q,
  enforced: true,
  overridden: false,
})

describe('quotas', () => {
  it('puts users first, then the API rows', () => {
    const items = quotaItems(
      [
        quota('webhooks', { type: 'limited', max: 5 }),
        quota('users', { type: 'limited', max: 1000 }),
        quota('policies', { type: 'unlimited' }),
      ],
      250
    )
    expect(items.map((i) => i.label)).toEqual(['Monthly active users', 'Webhooks', 'Policies'])
    expect(items[0]).toMatchObject({ value: 250, max: 1000, text: '250 of 1,000' })
    expect(items[1]).toMatchObject({ max: 5, text: 'Up to 5' })
    expect(items[2]).toMatchObject({ max: 0, text: 'Unlimited' })
  })

  it('handles unlimited users and a missing figure', () => {
    const [users] = quotaItems([quota('users', { type: 'unlimited' })], null)
    expect(users).toMatchObject({ value: 0, text: '0, unlimited' })
  })
})
