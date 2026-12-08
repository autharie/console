import { Icon } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import type { TicketContext } from '../../types'

export function ContextView({ context }: { context: TicketContext }) {
  return (
    <pre className='my-2 overflow-x-auto rounded-md border border-border bg-surface px-4 py-3.5 font-mono text-[12.5px]/[1.7]'>
      {JSON.stringify(context, null, 2)}
    </pre>
  )
}

export function CopyJsonButton({ context }: { context: TicketContext }) {
  const copy = () => {
    void navigator.clipboard?.writeText(JSON.stringify(context, null, 2))
    toast('Copied')
  }
  return (
    <Button variant='ghost' size='sm' onClick={copy}>
      <Icon name='copy' />
      Copy JSON
    </Button>
  )
}
