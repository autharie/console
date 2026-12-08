import type { Schemas } from '@/api/api.client'
import { surveyBody, type SurveyAnswers } from '@/domain/shared/adapters/exit-survey'

export const SURVEY_FAILED = 'Could not send your answer'

type Flow = {
  orgId: string
  deploymentId: string
  answers: SurveyAnswers
  post: (orgId: string, body: Schemas.CreateExitSurveyRequest) => Promise<unknown>
  notify: (message: string) => void
  remove: () => void
}

export async function sendThenDelete(flow: Flow): Promise<void> {
  const body = surveyBody(flow.deploymentId, flow.answers)
  try {
    if (body) await flow.post(flow.orgId, body)
  } catch {
    flow.notify(SURVEY_FAILED)
  }
  flow.remove()
}
