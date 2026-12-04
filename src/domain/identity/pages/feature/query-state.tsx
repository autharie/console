import type { ReactNode } from 'react'

import { Box, Callout, PageHeader } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import { messageOf } from '../../lib/errors'
import { useToastOnError } from './hooks'

export type QueryStatus = {
  isLoading: boolean
  error: Error | null
  retry: () => void
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className='grid gap-3 p-4' aria-busy='true'>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className='h-9' />
      ))}
    </div>
  )
}

export function ErrorNotice({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <Callout
      tone='er'
      icon='alert'
      className='m-4'
      actions={
        <Button size='sm' onClick={retry}>
          Retry
        </Button>
      }
    >
      {messageOf(error)}
    </Callout>
  )
}

type GateProps = QueryStatus & {
  title?: string
  hint?: ReactNode
  children: ReactNode
}

export function QueryGate({ isLoading, error, retry, title, hint, children }: GateProps) {
  useToastOnError(error)
  if (!isLoading && !error) return <>{children}</>
  return (
    <>
      {title ? <PageHeader title={title} /> : null}
      <Box>
        {error ? (
          <ErrorNotice error={error} retry={retry} />
        ) : (
          <>
            <SkeletonRows />
            {hint ? (
              <p className='m-0 px-4 pb-4 text-[13px] text-muted-foreground' role='status'>
                {hint}
              </p>
            ) : null}
          </>
        )}
      </Box>
    </>
  )
}
