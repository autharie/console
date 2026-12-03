import { useEffect } from 'react'

import { EmptyState } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { messageOf } from '../../notify'

export function LoadingState() {
  return (
    <div className='flex justify-center py-16'>
      <Spinner />
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  useEffect(() => {
    toast(messageOf(error))
  }, [error])
  return (
    <EmptyState>
      <p className='m-0 mb-3'>{messageOf(error)}</p>
      <Button onClick={onRetry}>Retry</Button>
    </EmptyState>
  )
}

export function ForbiddenState() {
  return (
    <EmptyState>
      <p className='m-0 mb-1 font-medium text-foreground'>Platform access required</p>
      <p className='m-0'>Your account has no platform right. Ask an operator to grant one.</p>
    </EmptyState>
  )
}
