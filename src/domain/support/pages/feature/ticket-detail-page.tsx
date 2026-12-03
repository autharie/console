import { useDataPlanes } from '@/api/shared.api'
import {
  useReopenTicket,
  useReplyTicket,
  useResolveTicket,
  useRunDiagnostics,
  useSetTicketStatus,
  useTicket,
} from '@/api/support.api'
import { toast } from '@/components/mockup/layer'
import { orgPath, platformPath } from '@/lib/nav'

import type { Ticket, TicketActor, TicketStatus } from '../../types'
import { TicketDetailView, TicketNotFound } from '../ui/ticket-detail-view'

type Props = { ticketId: string; orgId?: string }

export function TicketDetailPage({ ticketId, orgId }: Props) {
  const staff = orgId === undefined
  const actor: TicketActor = staff ? 'staff' : 'customer'
  const ticket = useTicket(ticketId)
  const planes = useDataPlanes().data
  const reply = useReplyTicket()
  const resolve = useResolveTicket()
  const reopen = useReopenTicket()
  const status = useSetTicketStatus()
  const diagnostics = useRunDiagnostics()

  if (ticket.isPending) return null
  const found: Ticket | null = ticket.data ?? null
  const backTarget = orgId === undefined ? platformPath('support') : orgPath(orgId, 'support')
  if (!found || (!staff && found.orgId !== orgId)) return <TicketNotFound backTarget={backTarget} />

  const planeName = found.context.data_plane?.id
  const plane = planeName ? planes?.find((p) => p.name === planeName) : undefined

  const onReply = (text: string, note: boolean) => {
    if (!text.trim()) {
      toast('Write a message first')
      return
    }
    reply.mutate(
      { id: found.id, actor, text, note },
      { onSuccess: () => toast(note ? 'Internal note added' : 'Reply sent') }
    )
  }

  return (
    <TicketDetailView
      ticket={found}
      staff={staff}
      backTarget={backTarget}
      dataPlaneTarget={plane ? platformPath(`dataplanes/${plane.id}`) : undefined}
      onReply={onReply}
      onResolve={() =>
        resolve.mutate(
          { id: found.id, actor },
          { onSuccess: () => toast(`${found.reference} resolved`) }
        )
      }
      onReopen={() =>
        reopen.mutate(found.id, { onSuccess: () => toast(`${found.reference} reopened`) })
      }
      onStatus={(value: TicketStatus) =>
        status.mutate({ id: found.id, status: value }, { onSuccess: () => toast('Status updated') })
      }
      onDiagnostics={() =>
        diagnostics.mutate(found.id, { onSuccess: () => toast('Diagnostics done') })
      }
      onAssign={() => toast('Assigned to Nathael B.')}
    />
  )
}
