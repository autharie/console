import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { DeploymentDetail } from '../../adapters/deployment-detail'
import { DeploymentPage } from './deployment-page'

type Props = ComponentProps<typeof DeploymentPage>

const ignore = () => undefined

const deployment: DeploymentDetail = {
  id: 'd1',
  name: 'acme-prod',
  status: 'ok',
  label: 'Running',
  failure: null,
  organisationId: 'o1',
  organisation: 'Acme',
  dataPlaneId: 'p1',
  dataPlane: 'plane-1',
  region: 'fr-par',
  offer: 'Dev',
  version: '0.9.2',
  kind: 'FerrisKey',
  environment: 'Production',
  hosting: 'Autharie cloud',
  namespace: 'production-acme-prod-d1',
  created: 'Dec 1 09:30 UTC',
  deployed: 'Dec 1 09:42 UTC',
  cpu: '0.5 vCPU',
  memory: '1 GiB',
  storage: '10 GiB',
  replicas: '1',
  databaseInstances: '1',
  autoUpgrade: 'Patch releases',
  maintenance: 'None',
  network: 'Open to everyone',
  logShipping: 'Off',
  lastRestore: 'Never drilled',
  restoredFrom: '—',
}

const render = (overrides: Partial<Props> = {}) =>
  renderToStaticMarkup(
    <DeploymentPage
      deployment={deployment}
      onBack={ignore}
      onOrganisation={ignore}
      onDataPlane={ignore}
      uptime={null}
      downtime={null}
      {...overrides}
    />
  )

describe('platform deployment page', () => {
  it('shows where the deployment runs', () => {
    const html = render()
    expect(html).toContain('acme-prod')
    expect(html).toContain('production-acme-prod-d1')
    expect(html).toContain('plane-1')
    expect(html).toContain('Open data plane')
  })

  it('offers no data plane link before the deployment is placed', () => {
    const html = render({
      deployment: { ...deployment, dataPlaneId: null, dataPlane: '—' },
      onDataPlane: null,
    })
    expect(html).not.toContain('Open data plane')
  })

  it('shows why a failed deployment failed', () => {
    const html = render({
      deployment: { ...deployment, status: 'er', label: 'Failed', failure: 'no room on fr-par' },
    })
    expect(html).toContain('no room on fr-par')
  })
})
