import { useState } from 'react'

import { closeDialog, DialogFrame, DialogText } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { DeleteSurveyFields } from '../ui/delete-survey'

export type SurveyAnswers = { reason: string; comment: string; score: number }

export function DeleteSurveyDialog({
  name,
  onDelete,
}: {
  name: string
  onDelete: (answers: SurveyAnswers) => void
}) {
  const [reason, setReason] = useState('')
  const [comment, setComment] = useState('')
  const [score, setScore] = useState(0)
  const [submitted, setSubmitted] = useState(false)

  const submit = () => {
    setSubmitted(true)
    if (!reason || !score) return
    closeDialog()
    onDelete({ reason, comment: comment.trim(), score })
  }

  return (
    <DialogFrame
      title={`Before you delete ${name}`}
      footer={
        <>
          <Button variant='ghost' onClick={closeDialog}>
            Cancel
          </Button>
          <Button variant='danger' onClick={submit}>
            Delete deployment
          </Button>
        </>
      }
    >
      <DialogText>
        Three short questions. They help us improve, and we read every answer.
      </DialogText>
      <DeleteSurveyFields
        reason={reason}
        comment={comment}
        score={score}
        reasonError={submitted && !reason}
        scoreError={submitted && !score}
        onReason={setReason}
        onComment={setComment}
        onScore={setScore}
      />
    </DialogFrame>
  )
}
