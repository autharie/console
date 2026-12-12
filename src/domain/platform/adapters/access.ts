import type { Schemas } from '@/api/api.client'

export type HostedOrganisation = Schemas.HostedOrganisation

export const deploymentsText = (count: number) =>
  `${count} ${count === 1 ? 'deployment' : 'deployments'}`

export const hostedNotice = (organisation: HostedOrganisation) =>
  `${organisation.name} keeps ${deploymentsText(organisation.deployments)} on this plane. New deployments from ${organisation.name} go to another plane.`

export const OPEN_TEXT = 'Open to every organisation that has the offer.'

export const OPEN_HINT = 'Leave empty to open the plane to every organisation that has the offer.'

export const sameIds = (a: ReadonlyArray<string>, b: ReadonlyArray<string>) =>
  a.length === b.length && [...a].sort().every((id, index) => id === [...b].sort()[index])

export function hostedAfter(
  access: Schemas.DataPlaneAccessResponse,
  selected: ReadonlyArray<string>,
  counts: ReadonlyMap<string, number>,
  organisations: ReadonlyArray<Schemas.OrganisationSummary>
): HostedOrganisation[] {
  if (selected.length === 0) return []
  const kept = new Set(selected)
  const known = new Map(
    [...organisations, ...access.allowed].map((organisation) => [organisation.id, organisation])
  )
  const staying = new Map(
    access.hosted_outside
      .filter((organisation) => !kept.has(organisation.id))
      .map((organisation) => [organisation.id, organisation])
  )
  for (const [id, deployments] of counts) {
    if (kept.has(id) || staying.has(id) || deployments === 0) continue
    const organisation = known.get(id) ?? { id, name: id, slug: id }
    staying.set(id, { ...organisation, deployments })
  }
  return [...staying.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export const countByOrganisation = (
  deployments: ReadonlyArray<Schemas.Deployment>,
  isLive: (deployment: Schemas.Deployment) => boolean
): Map<string, number> => {
  const counts = new Map<string, number>()
  for (const deployment of deployments) {
    if (!isLive(deployment)) continue
    counts.set(deployment.organisation_id, (counts.get(deployment.organisation_id) ?? 0) + 1)
  }
  return counts
}
