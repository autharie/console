import { apiMessage } from '@/api/deployment.api'
import { Callout, EmptyState } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

export function Loading() {
  return (
    <EmptyState>
      <Spinner className='mx-auto' />
    </EmptyState>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Callout
      tone='er'
      icon='alert'
      className='my-3'
      actions={
        <Button size='sm' onClick={onRetry}>
          Retry
        </Button>
      }
    >
      {apiMessage(error)}
    </Callout>
  )
}
