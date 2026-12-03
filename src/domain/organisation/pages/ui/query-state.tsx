import { Callout } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import { errorMessage } from '../../lib/error-message'

export function LoadingBlock() {
  return (
    <div role='status' aria-label='Loading' className='grid gap-3'>
      <Skeleton className='h-7 w-1/4' />
      <Skeleton className='h-4 w-2/5' />
      <Skeleton className='h-40 w-full' />
    </div>
  )
}

type LoadErrorProps = { error: unknown; onRetry?: () => void }

export function LoadError({ error, onRetry }: LoadErrorProps) {
  return (
    <Callout
      tone='er'
      icon='alert'
      actions={
        onRetry ? (
          <Button size='sm' onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {errorMessage(error)}
    </Callout>
  )
}

type QueryGateProps = {
  error: unknown
  ready: boolean
  onRetry?: () => void
  children: React.ReactNode
}

export function QueryGate({ error, ready, onRetry, children }: QueryGateProps) {
  if (error && !ready) return <LoadError error={error} onRetry={onRetry} />
  if (!ready) return <LoadingBlock />
  return <>{children}</>
}
