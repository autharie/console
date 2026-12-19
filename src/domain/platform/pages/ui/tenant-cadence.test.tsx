import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { CadenceView } from '../../adapters/cadence'
import { TenantCadence, TenantPage } from './tenant-page'

const ignore = () => Promise.resolve(true)

const render = (view: CadenceView | undefined) =>
  renderToStaticMarkup(<TenantCadence view={view} onChange={ignore} />)

describe('tenant billing cadence', () => {
  it('shows the cadence in force and when a change applies', () => {
    const html = render({ current: 'hourly', next: null })
    expect(html).toContain('Billing cadence')
    expect(html).toContain('Billed hourly this month.')
    expect(html).toContain('The change applies from the 1st of next month.')
    expect(html).toContain('Monthly')
    expect(html).toContain('Save cadence')
  })

  it('shows the pending switch with the month it applies from', () => {
    const html = render({ current: 'hourly', next: { cadence: 'monthly', from: '2027-01' } })
    expect(html).toContain('Switches to monthly on 1 January 2027.')
  })

  it('shows nothing until the cadence is read', () => {
    expect(render(undefined)).toBe('')
  })

  it('has nothing to save while the cadence in force is picked', () => {
    expect(render({ current: 'hourly', next: null })).toMatch(
      /<button[^>]*disabled=""[^>]*>Save cadence/
    )
  })

  it('leaves the control out of the organisation page without the right', () => {
    const page = (cadence: ReturnType<typeof TenantCadence> | null) =>
      renderToStaticMarkup(
        <TenantPage
          tenant={{
            id: 'o1',
            name: 'Acme',
            slug: 'acme',
            plan: 'Free',
            status: 'ok',
            statusLabel: 'Active',
            deployments: 0,
            members: 1,
          }}
          tab='offers'
          onTab={ignore}
          onBack={ignore}
          onDeployment={ignore}
          onBehalf={ignore}
          onSuspend={ignore}
          onReactivate={ignore}
          deployments={[]}
          offers={[]}
          onOffer={ignore}
          limits={[]}
          onSaveLimits={ignore}
          quotas={null}
          currentPlan='free'
          onChangePlan={ignore}
          cadence={cadence}
          revenue={null}
          features={null}
        />
      )
    expect(page(null)).not.toContain('Billing cadence')
    expect(
      page(<TenantCadence view={{ current: 'monthly', next: null }} onChange={ignore} />)
    ).toContain('Billing cadence')
  })
})
