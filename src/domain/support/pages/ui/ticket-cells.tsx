import { Tag } from '@/components/mockup'

import { severityOf } from '../../data/catalog'
import type { Ticket } from '../../types'

export function TypeCell({ ticket }: { ticket: Ticket }) {
  if (ticket.type === 'org') return <Tag>Organisation</Tag>
  return (
    <>
      <Tag tone='br'>Deployment</Tag>
      <span className='block font-mono text-[12.5px] text-subtle'>{ticket.deploymentName}</span>
    </>
  )
}

export function SeverityCell({ ticket }: { ticket: Ticket }) {
  return (
    <span className='text-muted-foreground'>
      {ticket.type === 'dep' ? severityOf(ticket.severity).label : '—'}
    </span>
  )
}

export function RequestCell({ ticket, showOrg }: { ticket: Ticket; showOrg?: boolean }) {
  return (
    <>
      <span className='block font-medium'>{ticket.subject}</span>
      <span className='block font-mono text-[12.5px] text-subtle'>
        {showOrg ? ticket.reference : `${ticket.reference} · ${ticket.requester}`}
      </span>
    </>
  )
}
