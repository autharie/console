import { createRoute } from '@tanstack/react-router'

import { parseListSearch } from '@/lib/search'
import '@/domain/profile/register'
import '@/domain/support/register'
import { NewTicketPage } from '@/domain/support/pages/feature/new-ticket-page'
import { StaffSupportPage } from '@/domain/support/pages/feature/staff-support-page'
import { SupportListPage } from '@/domain/support/pages/feature/support-list-page'
import { TicketDetailPage } from '@/domain/support/pages/feature/ticket-detail-page'
import {
  parseNewTicketSearch,
  parseStaffListSearch,
  parseSupportListSearch,
} from '@/domain/support/search'
import { rootRoute } from '@/router'

const orgListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/o/$orgId/support',
  validateSearch: parseSupportListSearch,
  component: function OrgSupportList() {
    const { orgId } = orgListRoute.useParams()
    return <SupportListPage orgId={orgId} search={orgListRoute.useSearch()} />
  },
})

const orgNewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/o/$orgId/support/new',
  validateSearch: parseNewTicketSearch,
  component: function OrgSupportNew() {
    const { orgId } = orgNewRoute.useParams()
    return <NewTicketPage orgId={orgId} search={orgNewRoute.useSearch()} />
  },
})

const orgTicketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/o/$orgId/support/$ticketId',
  validateSearch: parseListSearch,
  component: function OrgSupportTicket() {
    const { orgId, ticketId } = orgTicketRoute.useParams()
    return <TicketDetailPage orgId={orgId} ticketId={ticketId} />
  },
})

const staffListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/platform/support',
  validateSearch: parseStaffListSearch,
  component: function PlatformSupportList() {
    return <StaffSupportPage search={staffListRoute.useSearch()} />
  },
})

const staffTicketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/platform/support/$ticketId',
  validateSearch: parseListSearch,
  component: function PlatformSupportTicket() {
    const { ticketId } = staffTicketRoute.useParams()
    return <TicketDetailPage ticketId={ticketId} />
  },
})

export const supportRoutes = [
  orgListRoute,
  orgNewRoute,
  orgTicketRoute,
  staffListRoute,
  staffTicketRoute,
]
