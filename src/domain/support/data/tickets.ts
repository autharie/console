import { DEPLOYMENTS } from '@/domain/shared/data/deployments'
import { ID } from '@/domain/shared/data/ids'

import { minutesAgo, snapshotDeployment, snapshotOrganisation, timestamp } from '../snapshot'
import { triage } from '../triage'
import type { MessageAuthor, SnapshotHints, Ticket, TicketContext, TicketMessage } from '../types'

const ACME = 'Acme Santé'
const SUD_PROD = '2b9e4a10-6d3c-4f7a-8e52-1c0b9a7d3e05'

const depId = (name: string) => DEPLOYMENTS.find((d) => d.name === name)?.id ?? DEPLOYMENTS[0]!.id

const hex = (n: number) => n.toString(16).padStart(4, '0')
const ticketUuid = (n: number) => `a1c4e7b0-3d52-4f96-8b1a-6e0d9c2f${hex(n)}`
const messageUuid = (n: number) => `b8d2f6a1-4e73-4a05-9c28-7f1e3d5b${hex(n)}`

let messageCounter = 0

const message = (
  who: MessageAuthor,
  name: string,
  at: number,
  text: string,
  withTriage?: TicketMessage['triage']
): TicketMessage => ({ id: messageUuid(++messageCounter), who, name, at, text, triage: withTriage })

const ASSISTANT = 'Autharie assistant'

type Seed = Pick<
  Ticket,
  'reference' | 'type' | 'category' | 'severity' | 'subject' | 'status' | 'requester' | 'context'
> &
  Partial<Pick<Ticket, 'orgId' | 'orgName' | 'deploymentId' | 'deploymentName' | 'hints'>> & {
    createdAt: number
    updatedAt: number
    messages: TicketMessage[]
  }

let ticketCounter = 0

const ticket = (seed: Seed): Ticket => ({
  id: ticketUuid(++ticketCounter),
  orgId: ID.org.acmeSante,
  orgName: ACME,
  hints: {},
  ...seed,
})

const dep = (name: string, hints: SnapshotHints, at: number, logs = true): TicketContext =>
  snapshotDeployment(depId(name), ACME, { ...hints, logs }, at)

const org = (at: number): TicketContext => snapshotOrganisation(ACME, {}, at)

const eu = dep('acme-eu', { ref: 'deployment banner' }, minutesAgo(0, 12))
const prod = dep('acme-prod', { ref: 'logs page' }, minutesAgo(26, 0))
const portal = dep('partners-portal', { ref: 'webhooks' }, minutesAgo(96, 0), false)
const org1 = org(minutesAgo(72, 0))
const org2 = org(minutesAgo(240, 0))
const org3 = org(minutesAgo(500, 0))

const NATHAEL = 'Nathael Bonnal'
const HUGO = 'Hugo Petit'
const LEA = 'Léa M.'

const clinique: TicketContext = {
  scope: 'deployment',
  taken_at: timestamp(minutesAgo(0, 40)),
  organisation: { name: 'Clinique Sud', plan: 'Enterprise' },
  deployment: {
    id: 'sud-prod',
    status: 'Running',
    version: '0.9.2',
    offer: 'Enterprise',
    region: 'fr-mrs',
  },
  data_plane: {
    id: 'clinique-sud-k3s',
    provider: 'Customer',
    operator_version: '1.4.2',
    status: 'Ready',
  },
  health: { uptime_90d: '99.91%', last_backup: 'today 02:00, verified' },
  logs: [
    {
      t: '09:12:03',
      level: 'error',
      msg: 'tls handshake failed host=auth.clinique-sud.fr',
      src: 'gateway',
    },
  ],
}

const mutuelle: TicketContext = {
  scope: 'organisation',
  taken_at: timestamp(minutesAgo(5, 0)),
  organisation: { name: 'Mutuelle Horizon', plan: 'Business' },
  billing: { state: 'active' },
}

const pharmalib: TicketContext = {
  scope: 'organisation',
  taken_at: timestamp(minutesAgo(30, 0)),
  organisation: { name: 'Pharmalib', plan: 'Starter' },
  billing: { state: 'payment overdue' },
}

export const TICKETS: Ticket[] = [
  ticket({
    reference: 'SUP-1048',
    type: 'dep',
    deploymentId: depId('acme-eu'),
    deploymentName: 'acme-eu',
    category: 'provisioning',
    severity: 'blocked',
    subject: 'acme-eu could not be created',
    status: 'wait',
    createdAt: minutesAgo(0, 12),
    updatedAt: minutesAgo(0, 3),
    requester: NATHAEL,
    context: eu,
    hints: { ref: 'deployment banner' },
    messages: [
      message(
        'you',
        NATHAEL,
        minutesAgo(0, 12),
        'The new deployment in Frankfurt failed at the end of provisioning. We need it for the pilot with Clinique Sud next week.'
      ),
      message('agent', ASSISTANT, minutesAgo(0, 12), '', triage(eu, 'provisioning')),
      message(
        'sup',
        LEA,
        minutesAgo(0, 3),
        'Hi Nathael, the analysis is right: fast-ssd is not installed on de-fra-1 yet. I can map Business to "standard" on that data plane now. Performance is slightly lower than fast-ssd. Do you want me to go ahead?'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1044',
    type: 'dep',
    deploymentId: depId('acme-prod'),
    deploymentName: 'acme-prod',
    category: 'performance',
    severity: 'degraded',
    subject: 'Slow sign-in after the password step',
    status: 'open',
    createdAt: minutesAgo(26, 0),
    updatedAt: minutesAgo(22, 0),
    requester: HUGO,
    context: prod,
    hints: { ref: 'logs page' },
    messages: [
      message(
        'you',
        HUGO,
        minutesAgo(26, 0),
        'Some patients wait about a second after typing their password. It started yesterday.'
      ),
      message('agent', ASSISTANT, minutesAgo(26, 0), '', triage(prod, 'performance')),
      message(
        'sup',
        'Nathael B. (Autharie)',
        minutesAgo(22, 0),
        'Thanks. I confirm the relay throttling. I am checking whether other deployments of the data plane are affected.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1041',
    type: 'org',
    category: 'billing',
    severity: 'question',
    subject: 'Company name on invoice AUT-2026-0871',
    status: 'done',
    createdAt: minutesAgo(72, 0),
    updatedAt: minutesAgo(66, 0),
    requester: HUGO,
    context: org1,
    messages: [
      message(
        'you',
        HUGO,
        minutesAgo(72, 0),
        'The invoice says "Acme Santé" but our legal name is "Acme Santé SAS".'
      ),
      message('agent', ASSISTANT, minutesAgo(72, 0), '', triage(org1, 'billing')),
      message(
        'sup',
        LEA,
        minutesAgo(66, 0),
        'Done: the legal entity is updated and the invoice was reissued. You will find it in Plan & invoices.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1037',
    type: 'org',
    category: 'plan',
    severity: 'question',
    subject: 'Can we get more than 5 seats?',
    status: 'done',
    createdAt: minutesAgo(240, 0),
    updatedAt: minutesAgo(230, 0),
    requester: NATHAEL,
    context: org2,
    messages: [
      message(
        'you',
        NATHAEL,
        minutesAgo(240, 0),
        'We will be 8 people by January. Is it possible to raise the seat limit?'
      ),
      message(
        'sup',
        LEA,
        minutesAgo(230, 0),
        'Yes. I raised the limit of your organisation to 10 seats.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1033',
    type: 'dep',
    deploymentId: depId('partners-portal'),
    deploymentName: 'partners-portal',
    category: 'webhooks',
    severity: 'degraded',
    subject: 'Zapier endpoint answers 410',
    status: 'done',
    createdAt: minutesAgo(96, 0),
    updatedAt: minutesAgo(90, 0),
    requester: NATHAEL,
    context: portal,
    hints: { ref: 'webhooks' },
    messages: [
      message('you', NATHAEL, minutesAgo(96, 0), 'All deliveries to our Zapier hook fail.'),
      message('agent', ASSISTANT, minutesAgo(96, 0), '', triage(portal, 'webhooks')),
      message(
        'you',
        NATHAEL,
        minutesAgo(90, 0),
        'Found it: the Zap was deleted. Resolved on our side.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1029',
    type: 'org',
    category: 'security',
    severity: 'question',
    subject: 'Data processing agreement (DPA)',
    status: 'done',
    createdAt: minutesAgo(500, 0),
    updatedAt: minutesAgo(480, 0),
    requester: NATHAEL,
    context: org3,
    messages: [
      message('you', NATHAEL, minutesAgo(500, 0), 'Could you send us the DPA to sign?'),
      message(
        'sup',
        LEA,
        minutesAgo(480, 0),
        'Sent by email to nathael@acme-sante.fr, with the sub-processors list.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1050',
    orgId: ID.tenant.cliniqueSud,
    orgName: 'Clinique Sud',
    type: 'dep',
    deploymentId: SUD_PROD,
    deploymentName: 'sud-prod',
    category: 'network',
    severity: 'blocked',
    subject: 'Cannot reach auth.clinique-sud.fr',
    status: 'open',
    createdAt: minutesAgo(0, 40),
    updatedAt: minutesAgo(0, 40),
    requester: 'A. Leclerc',
    context: clinique,
    messages: [
      message(
        'you',
        'A. Leclerc',
        minutesAgo(0, 40),
        'Since this morning our users get a certificate error on our domain.'
      ),
    ],
  }),
  ticket({
    reference: 'SUP-1049',
    orgId: ID.tenant.mutuelleHorizon,
    orgName: 'Mutuelle Horizon',
    type: 'org',
    category: 'billing',
    severity: 'question',
    subject: 'Receipt for the November invoice',
    status: 'open',
    createdAt: minutesAgo(5, 0),
    updatedAt: minutesAgo(5, 0),
    requester: 'S. Roy',
    context: mutuelle,
    messages: [
      message('you', 'S. Roy', minutesAgo(5, 0), 'Can you send a receipt with our PO number?'),
    ],
  }),
  ticket({
    reference: 'SUP-1046',
    orgId: ID.tenant.pharmalib,
    orgName: 'Pharmalib',
    type: 'org',
    category: 'billing',
    severity: 'degraded',
    subject: 'Payment overdue, how to update the card?',
    status: 'wait',
    createdAt: minutesAgo(30, 0),
    updatedAt: minutesAgo(28, 0),
    requester: 'M. Perrin',
    context: pharmalib,
    messages: [
      message(
        'you',
        'M. Perrin',
        minutesAgo(30, 0),
        'Our card was declined, I cannot find where to change it.'
      ),
      message(
        'sup',
        LEA,
        minutesAgo(28, 0),
        'You can change it in Plan & invoices › Update card. Tell me when it is done and I will retry the charge.'
      ),
    ],
  }),
]
