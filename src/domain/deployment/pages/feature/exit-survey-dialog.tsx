import { useState } from 'react'

import { postExitSurvey } from '@/api/exit-survey.api'
import { closeDialog, DialogFrame, DialogText, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { EMPTY_ANSWERS, type SurveyAnswers } from '@/domain/shared/adapters/exit-survey'

import { ExitSurveyFields } from '../ui/exit-survey-fields'
import { sendThenDelete } from './exit-survey-flow'

type Props = {
  name: string
  orgId: string
  deploymentId: string
  onDelete: () => void
}

export function ExitSurveyDialog({ name, orgId, deploymentId, onDelete }: Props) {
  const [answers, setAnswers] = useState<SurveyAnswers>(EMPTY_ANSWERS)
  const [missing, setMissing] = useState(false)
  const [busy, setBusy] = useState(false)

  const skip = () => {
    closeDialog()
    onDelete()
  }

  const send = async () => {
    if (!answers.reason) {
      setMissing(true)
      return
    }
    setBusy(true)
    await sendThenDelete({
      orgId,
      deploymentId,
      answers,
      post: postExitSurvey,
      notify: toast,
      remove: onDelete,
    })
    closeDialog()
  }

  return (
    <DialogFrame
      title={`Before you delete ${name}`}
      footer={
        <>
          <Button variant='ghost' disabled={busy} onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='default' disabled={busy} onClick={skip}>
            Skip
          </Button>
          <Button variant='danger' disabled={busy} onClick={() => void send()}>
            Send and delete
          </Button>
        </>
      }
    >
      <DialogText>
        A few optional questions. They help us improve, and we read every answer.
      </DialogText>
      <ExitSurveyFields
        answers={answers}
        reasonError={missing && !answers.reason}
        disabled={busy}
        onChange={setAnswers}
      />
    </DialogFrame>
  )
}
