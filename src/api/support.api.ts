import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import * as db from './mock/support.db'
import { useSetSupportWaiting } from './shared.api'

export const supportKeys = {
  all: ['support'] as const,
  tickets: ['support', 'tickets'] as const,
  ticket: (id: string) => ['support', 'tickets', id] as const,
}

export const useTickets = () => useQuery({ queryKey: supportKeys.tickets, queryFn: db.listTickets })

export const useTicket = (id: string) =>
  useQuery({ queryKey: supportKeys.ticket(id), queryFn: () => db.getTicket(id) })

export const useCreateTicket = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.createTicket,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}

export const useReplyTicket = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.replyTicket,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}

export const useResolveTicket = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.resolveTicket,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}

export const useReopenTicket = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.reopenTicket,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}

export const useRunDiagnostics = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.runDiagnostics,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}

export const useSetTicketStatus = () => {
  const client = useQueryClient()
  const setWaiting = useSetSupportWaiting()
  return useMutation({
    mutationFn: db.setTicketStatus,
    onSuccess: async (ticket) => {
      await client.invalidateQueries({ queryKey: supportKeys.all })
      setWaiting.mutate({ organisation: ticket.orgId, count: db.waitingCount(ticket.orgId) })
    },
  })
}
