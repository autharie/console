import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DATA_PLANES } from '@/domain/shared/data/data-planes'
import { DataPlanePage } from './dataplane-page'

type Props = ComponentProps<typeof DataPlanePage>

const ignore = () => undefined
const shared = { ...DATA_PLANES[0], shared: true }

const render = (overrides: Partial<Props> = {}) =>
  renderToStaticMarkup(
    <DataPlanePage
      plane={shared}
      placed={[]}
      removable={false}
      onBack={ignore}
      onReissue={ignore}
      onDrain={ignore}
      onUndrain={ignore}
      onReshape={ignore}
      onEditOrganisations={ignore}
      onRemove={ignore}
      onDeployment={ignore}
      {...overrides}
    />
  )

describe('data plane organisations', () => {
  it('has no section for a plane that is not shared', () => {
    expect(render({ access: undefined })).not.toContain('Edit organisations…')
  })

  it('says an unrestricted plane is open', () => {
    const html = render({ access: { allowed: [], hosted_outside: [] } })
    expect(html).toContain('Open to every organisation that has the offer.')
    expect(html).toContain('Edit organisations…')
  })

  it('lists the allowed organisations', () => {
    const html = render({
      access: { allowed: [{ id: 'a', name: 'Acme', slug: 'acme' }], hosted_outside: [] },
    })
    expect(html).toContain('Acme')
    expect(html).not.toContain('Open to every organisation')
  })

  it('names each organisation hosted outside the list with its deployments', () => {
    const html = render({
      access: {
        allowed: [{ id: 'b', name: 'Bolt', slug: 'bolt' }],
        hosted_outside: [{ id: 'a', name: 'Acme', slug: 'acme', deployments: 2 }],
      },
    })
    expect(html).toContain(
      'Acme keeps 2 deployments on this plane. New deployments from Acme go to another plane.'
    )
  })
})
