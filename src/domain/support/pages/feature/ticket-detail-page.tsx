import { useDataPlanes } from '@/api/shared.api'
import { useReopenTicket, useReplyTicket, useResolveTicket, useTicket } from '@/api/support.api'
import { toast } from '@/components/mockup/layer'
import { orgPath, platformPath } from '@/lib/nav'

import { dataPlaneName } from '../../adapters/ticket'
import { TicketDetailView, TicketNotFound } from '../ui/ticket-detail-view'

type Props = { ticketId: string; orgId?: string }

export function TicketDetailPage({ ticketId, orgId }: Props) {
  const staff = orgId === undefined
  const ticket = useTicket(orgId, ticketId)
  const planes = useDataPlanes().data
  const reply = useReplyTicket()
  const resolve = useResolveTicket()
  const reopen = useReopenTicket()

  if (ticket.isPending) return null
  const found = ticket.data ?? null
  const backTarget = orgId === undefined ? platformPath('support') : orgPath(orgId, 'support')
  if (!found || (!staff && found.orgId !== orgId)) return <TicketNotFound backTarget={backTarget} />

  const planeName = dataPlaneName(found.context)
  const plane = planeName ? planes?.find((p) => p.name === planeName) : undefined
  const ref = { orgId: found.orgId, id: found.id }

  const onReply = (text: string) => {
    if (!text.trim()) {
      toast('Write a message first')
      return
    }
    reply.mutate({ ...ref, text }, { onSuccess: () => toast('Reply sent') })
  }

  return (
    <TicketDetailView
      ticket={found}
      staff={staff}
      backTarget={backTarget}
      dataPlaneTarget={plane ? platformPath(`dataplanes/${plane.id}`) : undefined}
      onReply={onReply}
      onResolve={() =>
        resolve.mutate(ref, { onSuccess: () => toast(`${found.reference} resolved`) })
      }
      onReopen={() => reopen.mutate(ref, { onSuccess: () => toast(`${found.reference} reopened`) })}
    />
  )
}
