import type { Schemas } from '@/api/api.client'

import { isVersion } from './version'

export type PublishForm = {
  version: string
  risk: Schemas.BreakingRisk
  notes: string
  stepsThrough: string
  minimumOperatorVersion: string
}

export type PublishErrors = Partial<Record<keyof PublishForm, string>>

export type PublishResult = { request: Schemas.PublishReleaseRequest } | { errors: PublishErrors }

export const EMPTY_PUBLISH_FORM: PublishForm = {
  version: '',
  risk: 'none',
  notes: '',
  stepsThrough: '',
  minimumOperatorVersion: '',
}

const splitList = (input: string): string[] =>
  input
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)

export function validatePublish(form: PublishForm): PublishResult {
  const errors: PublishErrors = {}

  const version = form.version.trim()
  if (!version) errors.version = 'A version is required.'
  else if (!isVersion(version))
    errors.version = `'${version}' is not a version. Give an exact one, such as 26.0.1.`

  const steps = splitList(form.stepsThrough)
  const badStep = steps.find((step) => !isVersion(step))
  if (badStep) errors.stepsThrough = `'${badStep}' is not a version.`
  else if (steps.includes(version))
    errors.stepsThrough = 'A version cannot be a step towards itself.'

  const minimum = form.minimumOperatorVersion.trim()
  if (minimum && !isVersion(minimum))
    errors.minimumOperatorVersion = `'${minimum}' is not a version.`

  if (Object.keys(errors).length > 0) return { errors }

  const notes = form.notes.trim()
  return {
    request: {
      version,
      risk: form.risk,
      ...(notes ? { notes } : {}),
      ...(steps.length > 0 ? { steps_through: steps } : {}),
      ...(minimum ? { minimum_operator_version: minimum } : {}),
    },
  }
}
