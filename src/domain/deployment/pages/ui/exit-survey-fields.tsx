import { useId } from 'react'

import { Textarea } from '@/components/ui/textarea'
import {
  EXIT_REASONS,
  EXIT_SCORES,
  MAX_COMMENT,
  type SurveyAnswers,
} from '@/domain/shared/adapters/exit-survey'

type Props = {
  answers: SurveyAnswers
  reasonError: boolean
  disabled: boolean
  onChange: (next: SurveyAnswers) => void
}

const legend = 'mb-1.5 p-0 text-13 font-medium'

export function ExitSurveyFields({ answers, reasonError, disabled, onChange }: Props) {
  const commentId = useId()
  const errorId = useId()
  return (
    <div className='grid gap-4'>
      <fieldset
        disabled={disabled}
        aria-describedby={reasonError ? errorId : undefined}
        className='m-0 min-w-0 border-0 p-0'
      >
        <legend className={legend}>Why are you deleting this deployment?</legend>
        <div className='rounded-lg border border-border'>
          {EXIT_REASONS.map((r) => (
            <label
              key={r.code}
              className='flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0 hover:bg-surface'
            >
              <input
                type='radio'
                name='exit-reason'
                value={r.code}
                checked={answers.reason === r.code}
                onChange={() => onChange({ ...answers, reason: r.code })}
                className='size-4 accent-brand'
              />
              <span className='font-medium'>{r.label}</span>
            </label>
          ))}
        </div>
        {reasonError ? (
          <span id={errorId} role='alert' className='mt-1.5 block text-12-5 text-er'>
            Pick the main reason
          </span>
        ) : null}
      </fieldset>
      <fieldset disabled={disabled} className='m-0 min-w-0 border-0 p-0'>
        <legend className={legend}>How likely are you to come back? (optional)</legend>
        <div className='inline-flex flex-wrap gap-0.5 rounded-md bg-muted p-0.5'>
          {EXIT_SCORES.map((x) => (
            <label
              key={x.value}
              className='focus-within:ring-[3px] focus-within:ring-brand-soft flex h-7 cursor-pointer items-center rounded-md px-2.5 text-12-5 font-medium text-muted-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-seg'
            >
              <input
                type='radio'
                name='exit-score'
                value={x.value}
                checked={answers.score === x.value}
                onChange={() => onChange({ ...answers, score: x.value })}
                className='sr-only'
              />
              {x.value}
              {x.label ? <span className='ml-1 text-subtle'>{x.label}</span> : null}
            </label>
          ))}
        </div>
      </fieldset>
      <div className='grid gap-1.5'>
        <label htmlFor={commentId} className='text-13 font-medium'>
          What could we have done better? (optional)
        </label>
        <Textarea
          id={commentId}
          rows={3}
          maxLength={MAX_COMMENT}
          disabled={disabled}
          value={answers.comment}
          onChange={(e) => onChange({ ...answers, comment: e.target.value })}
          placeholder='A sentence is enough'
        />
      </div>
    </div>
  )
}
