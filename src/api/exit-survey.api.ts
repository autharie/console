import type { Schemas } from './api.client'
import { createApi } from './http'

export const postExitSurvey = async (
  organisationId: string,
  body: Schemas.CreateExitSurveyRequest
): Promise<string> =>
  (
    await createApi().post('/organisations/{organisation_id}/exit-surveys', {
      path: { organisation_id: organisationId },
      body,
    })
  ).data.id
