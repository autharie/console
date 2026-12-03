import { Box, Field } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import { EXIT_REASONS, EXIT_SCORES } from '../../data/settings'

type Props = {
  reason: string
  comment: string
  score: number
  reasonError: boolean
  scoreError: boolean
  onReason: (value: string) => void
  onComment: (value: string) => void
  onScore: (value: number) => void
}

export function DeleteSurveyFields(p: Props) {
  return (
    <>
      <Field
        label='1. Why are you deleting this deployment?'
        error={p.reasonError ? 'Pick the main reason' : undefined}
      >
        <Box>
          <div role='radiogroup' aria-label='Reason'>
            {EXIT_REASONS.map((r) => (
              <label
                key={r}
                className='flex cursor-pointer items-center gap-3 border-b border-border px-4 py-3 text-[13.5px] last:border-b-0 hover:bg-surface'
              >
                <input
                  type='radio'
                  name='exit-reason'
                  value={r}
                  checked={p.reason === r}
                  onChange={() => p.onReason(r)}
                  className='accent-brand'
                />
                <span className='font-medium'>{r}</span>
              </label>
            ))}
          </div>
        </Box>
      </Field>
      <Field label='2. What could we have done better?'>
        <Textarea
          rows={3}
          value={p.comment}
          onChange={(e) => p.onComment(e.target.value)}
          placeholder='Optional, a sentence is enough'
          aria-label='What could we have done better?'
        />
      </Field>
      <Field
        label='3. Would you use Autharie again for another project?'
        error={p.scoreError ? 'Choose an answer' : undefined}
      >
        <div
          role='radiogroup'
          aria-label='Would you use Autharie again'
          className='inline-flex flex-wrap gap-0.5 self-start rounded-md bg-muted p-0.5'
        >
          {EXIT_SCORES.map((x) => (
            <Button
              key={x.value}
              role='radio'
              aria-checked={p.score === x.value}
              variant='ghost'
              size='sm'
              onClick={() => p.onScore(x.value)}
              className={cn(
                'border-0',
                p.score === x.value && 'bg-background text-foreground shadow-seg'
              )}
            >
              {x.value}
              {x.label ? <span className='ml-1 text-subtle'>{x.label}</span> : null}
            </Button>
          ))}
        </div>
      </Field>
    </>
  )
}
