import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Billing } from '../../types'
import { BillingView } from './billing-view'

const ignore = () => undefined

const billing = (cadence: Billing['cadence']): Billing => ({
  plan: 'Free',
  cadence,
  card: 'No card',
  cardExpiry: '—',
  cardInfo: null,
  email: 'compta@acme.fr',
  hasAccount: true,
  paymentMethod: 'valid',
})

const render = (cadence: Billing['cadence']) =>
  renderToStaticMarkup(
    <BillingView
      billing={billing(cadence)}
      deployments={{ rows: [], total: 'Free', monthly: '€0' }}
      seatsUsed={1}
      seatsMax={5}
      summary={{ title: 'December 2026', total: '€0', deployments: 0 }}
      invoices={[]}
      onUpdateCard={ignore}
      onDownload={ignore}
    />
  )

describe('billing view cadence', () => {
  it('tells a monthly customer that a deleted deployment still owes the month', () => {
    const html = render('monthly')
    expect(html).toContain('Billing cadence')
    expect(html).toContain('Billed monthly')
    expect(html).toContain('a deleted deployment still owes the rest of the month')
  })

  it('tells an hourly customer they pay to the second', () => {
    const html = render('hourly')
    expect(html).toContain('Billed hourly')
    expect(html).toContain('Each deployment is billed to the second it ran.')
  })
})
