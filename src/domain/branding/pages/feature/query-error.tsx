import { useEffect } from 'react'

import { Callout } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { messageOf } from './message'

type QueryErrorProps = { error: unknown; onRetry: () => void }

export function QueryError({ error, onRetry }: QueryErrorProps) {
  const message = messageOf(error)
  useEffect(() => {
    toast(message)
  }, [message])
  return (
    <Callout
      tone='er'
      icon='tri'
      className='mb-5'
      actions={
        <Button size='sm' onClick={onRetry}>
          Retry
        </Button>
      }
    >
      {message}
    </Callout>
  )
}
