import type { Schemas } from '@/api/api.client'

export type BuildForm = { region: string; limit: string }

export type BuildErrors = { region?: string; limit?: string }

export type BuildValues = {
  region: string
  maxDeployments: number
  shape: Schemas.ClusterShape
  organisationIds?: ReadonlyArray<string>
}

export type BuildBasics = Omit<BuildValues, 'shape' | 'organisationIds'>

export function validateBuild(form: BuildForm): { errors: BuildErrors } | { values: BuildBasics } {
  const errors: BuildErrors = {}
  const region = form.region.trim()
  const limit = form.limit.trim()
  const maxDeployments = /^\d+$/.test(limit) ? Number(limit) : 0

  if (!region) errors.region = 'Enter a region'
  if (!Number.isSafeInteger(maxDeployments) || maxDeployments < 1) {
    errors.limit = 'Enter a whole number, at least 1'
  }

  if (errors.region || errors.limit) return { errors }
  return { values: { region, maxDeployments } }
}

export const toBuildRequest = (values: BuildValues): Schemas.BuildDataPlaneRequest => ({
  blueprint: 'launch',
  region: values.region,
  max_deployments: values.maxDeployments,
  shape: values.shape,
  ...(values.organisationIds?.length ? { organisation_ids: [...values.organisationIds] } : {}),
})
