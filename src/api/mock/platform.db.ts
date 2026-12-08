import type { Deployment } from '@/domain/shared/types'
import type { PlacedDeployment } from '@/domain/platform/types'

const SIZING: Record<string, readonly [string, string]> = {
  Starter: ['0.5', '1 GiB'],
  Business: ['2', '4 GiB'],
  Enterprise: ['4', '8 GiB'],
}

export function placedFromFleet(
  deployments: ReadonlyArray<Deployment>,
  planeName: string,
  organisationName: (orgId: string) => string
): PlacedDeployment[] {
  return deployments
    .filter((d) => d.dataPlane === planeName)
    .map((d) => {
      const [cpu, memory] = d.status === 'er' ? ['—', '—'] : (SIZING[d.plan] ?? ['—', '—'])
      return {
        id: d.id,
        name: d.name,
        organisation: organisationName(d.orgId),
        cpu,
        memory,
        status: d.status,
        label: d.label,
      }
    })
}
