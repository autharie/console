import { useEffect, useRef, useState } from 'react'

import {
  Box,
  Callout,
  CopyButton,
  EmptyState,
  Icon,
  PageHeader,
  RowList,
  StatusBadge,
  Tag,
  type StatusTone,
} from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import type { Target } from '@/lib/nav'

import { categoryLabel, severityOf, STATUS_LABEL } from '../../data/catalog'
import { dateTime, relative } from '../../format'
import type { Ticket, TicketStatus } from '../../types'
import { MessageItem } from './message-item'
import { SelectField } from './select-field'
import { CopyJsonButton, SnapshotView } from './snapshot-view'

const BADGE_TONE: Record<TicketStatus, StatusTone> = { open: 'in', wait: 'neutral', done: 'ok' }

const STAFF_STATUS = [
  ['open', 'Open'],
  ['wait', 'Awaiting customer'],
  ['done', 'Resolved'],
] as const

type DetailHandlers = {
  onReply: (text: string, note: boolean) => void
  onResolve: () => void
  onReopen: () => void
  onStatus: (status: TicketStatus) => void
  onDiagnostics: () => void
  onAssign: () => void
}

type TicketDetailViewProps = DetailHandlers & {
  ticket: Ticket
  staff: boolean
  backTarget: Target
  dataPlaneTarget?: Target
}

export function BackLink({ target }: { target: Target }) {
  return (
    <NavLink dest={target} className='text-[13px] text-muted-foreground hover:text-brand'>
      ← Support
    </NavLink>
  )
}

export function TicketNotFound({ backTarget }: { backTarget: Target }) {
  return (
    <EmptyState>
      This request does not exist.{' '}
      <Button size='sm' asChild>
        <NavLink dest={backTarget}>Back to support</NavLink>
      </Button>
    </EmptyState>
  )
}

function Meta({ ticket, staff }: { ticket: Ticket; staff: boolean }) {
  const label =
    staff && ticket.status === 'wait' ? 'Awaiting customer' : STATUS_LABEL[ticket.status].label
  const sev = severityOf(ticket.severity)
  return (
    <span className='mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5'>
      <StatusBadge tone={BADGE_TONE[ticket.status]}>{label}</StatusBadge>
      {ticket.type === 'dep' ? (
        <Tag tone='br'>Deployment · {ticket.deploymentName}</Tag>
      ) : (
        <Tag>Organisation</Tag>
      )}
      <Tag>{categoryLabel(ticket.type, ticket.category)}</Tag>
      {ticket.type === 'dep' ? (
        <Tag
          tone={
            ticket.severity === 'blocked' ? 'er' : ticket.severity === 'degraded' ? 'wa' : undefined
          }
        >
          {sev.label}
        </Tag>
      ) : null}
      <span className='font-mono text-[12.5px] text-subtle'>{ticket.reference}</span>
      {staff ? <Tag>{ticket.orgName}</Tag> : null}
    </span>
  )
}

function ReplyBox({ staff, onReply }: { staff: boolean; onReply: DetailHandlers['onReply'] }) {
  const [text, setText] = useState('')
  const [note, setNote] = useState(false)
  const send = () => {
    onReply(text, staff && note)
    if (text.trim()) {
      setText('')
      setNote(false)
    }
  }
  return (
    <Box>
      <div className='p-4'>
        <label htmlFor='ticket-reply' className='mb-1.5 block text-[13px] font-medium'>
          {staff ? 'Reply as Autharie support' : 'Reply'}
        </label>
        <Textarea
          id='ticket-reply'
          value={text}
          onChange={(e) => setText(e.target.value)}
          className='min-h-24'
          placeholder={staff ? 'Write to the customer' : 'Add details or answer the question'}
        />
        <div className='mt-2.5 flex flex-wrap items-center gap-2'>
          {staff ? (
            <label className='inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-border bg-background pr-2.5 pl-1.5 font-mono text-[12.5px] text-muted-foreground'>
              <Checkbox checked={note} onCheckedChange={setNote} /> Internal note
            </label>
          ) : null}
          <span className='flex-1' />
          <Button variant='pri' className='h-9' onClick={send}>
            Send
          </Button>
        </div>
      </div>
    </Box>
  )
}

function Thread({ ticket, staff }: { ticket: Ticket; staff: boolean }) {
  const list = useRef<HTMLDivElement>(null)
  const messages = ticket.messages.filter((m) => staff || m.who !== 'note')
  const previous = useRef(messages.length)
  useEffect(() => {
    if (messages.length !== previous.current) {
      previous.current = messages.length
      list.current?.lastElementChild?.scrollIntoView({ block: 'nearest' })
    }
  }, [messages.length])
  return (
    <div ref={list} className='grid gap-3'>
      {messages.map((m) => (
        <MessageItem key={m.id} message={m} />
      ))}
    </div>
  )
}

function CustomerDetails({ ticket }: { ticket: Ticket }) {
  const rows = [
    {
      label: 'Type',
      value:
        ticket.type === 'dep' ? (
          <>
            Deployment · <span className='font-mono text-[12.5px]'>{ticket.deploymentName}</span>
          </>
        ) : (
          'Organisation'
        ),
    },
    { label: 'Category', value: categoryLabel(ticket.type, ticket.category) },
    ...(ticket.type === 'dep'
      ? [{ label: 'Severity', value: severityOf(ticket.severity).label }]
      : []),
    { label: 'Opened', value: dateTime(ticket.createdAt) },
    { label: 'Last update', value: relative(ticket.updatedAt) },
    {
      label: 'Reference',
      value: <CopyButton strong value={ticket.reference} onCopied={() => toast('Copied')} />,
    },
  ]
  return (
    <Box title='Details'>
      <RowList rows={rows} />
      <p className='m-0 px-4 pb-3.5 text-[12.5px] text-subtle'>
        {ticket.type === 'dep'
          ? 'The state of the deployment and its recent logs were attached automatically.'
          : 'Your plan and billing state were attached automatically.'}
      </p>
    </Box>
  )
}

function StaffPanels({
  ticket,
  dataPlaneTarget,
  onStatus,
  onDiagnostics,
  onAssign,
}: Pick<TicketDetailViewProps, 'ticket' | 'dataPlaneTarget'> &
  Pick<DetailHandlers, 'onStatus' | 'onDiagnostics' | 'onAssign'>) {
  const { context } = ticket
  const taken = context.taken_at.replace('T', ' ').replace('Z', ' UTC')
  return (
    <>
      <Box title='Context sent with the request'>
        <div className='px-4 pt-1 pb-3'>
          <div className='my-2 flex flex-wrap items-center justify-between gap-2'>
            <span className='text-[12.5px] text-muted-foreground'>Taken {taken}</span>
            <CopyJsonButton context={context} />
          </div>
          <SnapshotView context={context} />
        </div>
      </Box>
      <Box title='Staff'>
        <div className='grid gap-2.5 p-4'>
          <div className='grid gap-1.5'>
            <span className='text-[13px] font-medium'>Status</span>
            <SelectField
              label='Status'
              value={ticket.status}
              options={STAFF_STATUS}
              onChange={(v) => onStatus(v as TicketStatus)}
            />
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button size='sm' onClick={onDiagnostics}>
              <Icon name='sliders' />
              Run diagnostics
            </Button>
            <Button variant='ghost' size='sm' onClick={onAssign}>
              Assign to me
            </Button>
          </div>
          {ticket.type === 'dep' && dataPlaneTarget ? (
            <Button size='sm' asChild>
              <NavLink dest={dataPlaneTarget}>Open the data plane</NavLink>
            </Button>
          ) : null}
        </div>
      </Box>
    </>
  )
}

export function TicketDetailView(props: TicketDetailViewProps) {
  const { ticket, staff } = props
  return (
    <>
      <BackLink target={props.backTarget} />
      <div className='mt-1.5'>
        <PageHeader
          title={ticket.subject}
          description={<Meta ticket={ticket} staff={staff} />}
          actions={
            ticket.status === 'done' ? (
              <Button onClick={props.onReopen}>Reopen</Button>
            ) : (
              <Button onClick={props.onResolve}>Mark as resolved</Button>
            )
          }
        />
      </div>
      <div className='grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-lg:grid-cols-1'>
        <div className='grid content-start gap-6'>
          <Thread ticket={ticket} staff={staff} />
          {ticket.status === 'done' ? (
            <Callout tone='ok' icon='okc'>
              This request is resolved. Reply to reopen it.
            </Callout>
          ) : null}
          <ReplyBox staff={staff} onReply={props.onReply} />
        </div>
        <div className='grid content-start gap-6'>
          {staff ? (
            <StaffPanels
              ticket={ticket}
              dataPlaneTarget={props.dataPlaneTarget}
              onStatus={props.onStatus}
              onDiagnostics={props.onDiagnostics}
              onAssign={props.onAssign}
            />
          ) : (
            <CustomerDetails ticket={ticket} />
          )}
        </div>
      </div>
    </>
  )
}
