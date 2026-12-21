import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { Deployment } from '@/domain/shared/types'

import { DeploymentCards } from './deployment-cards'

const deployment = (patch: Partial<Deployment>): Deployment => ({
  id: 'd1',
  orgId: 'o1',
  name: 'acme-prod',
  status: 'ok',
  label: 'Running',
  region: 'fr-par',
  dataPlane: '—',
  plan: 'Standard',
  version: '0.9.1',
  mau: 0,
  maxMau: 0,
  realms: 0,
  updated: 'Dec 2',
  updatedBy: '—',
  ...patch,
})

describe('DeploymentCards', () => {
  it('renders one linked card per deployment with logo, status and region', () => {
    const html = renderToStaticMarkup(
      <DeploymentCards
        deployments={[deployment({}), deployment({ id: 'd2', name: 'acme-dev' })]}
        latestVersion={null}
      />
    )
    expect(html.match(/<a /g)).toHaveLength(2)
    expect(html).toContain('/logos/ferriskey.png')
    expect(html).toContain('acme-prod')
    expect(html).toContain('Running')
    expect(html).toContain('fr-par')
  })

  it('flags an available upgrade', () => {
    const html = renderToStaticMarkup(
      <DeploymentCards deployments={[deployment({})]} latestVersion='0.9.2' />
    )
    expect(html).toContain('0.9.2 available')
  })
})
