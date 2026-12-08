import { useEffect, useRef, useState } from 'react'

import {
  Box,
  Callout,
  CopyButton,
  EmptyState,
  PageHeader,
  RowList,
  StatusBadge,
  Tag,
  type StatusTone,
} from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { Target } from '@/lib/nav'

import { categoryLabel, severityOf, STATUS_LABEL } from '../../data/catalog'
import { dateTime, relative } from '../../format'
import type { Ticket, TicketStatus } from '../../types'
import { MessageItem } from './message-item'
import { ContextView, CopyJsonButton } from './context-view'

const BADGE_TONE: Record<TicketStatus, StatusTone> = { open: 'in', wait: 'neutral', done: 'ok' }

type DetailHandlers = {
  onReply: (text: string) => void
  onResolve: () => void
  onReopen: () => void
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
  const send = () => {
    onReply(text)
    if (text.trim()) setText('')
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
          <span className='flex-1' />
          <Button variant='pri' className='h-9' onClick={send}>
            Send
          </Button>
        </div>
      </div>
    </Box>
  )
}

function Thread({ ticket }: { ticket: Ticket }) {
  const list = useRef<HTMLDivElement>(null)
  const messages = ticket.messages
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
}: Pick<TicketDetailViewProps, 'ticket' | 'dataPlaneTarget'>) {
  const { context } = ticket
  const taken = typeof context.taken_at === 'string' ? context.taken_at : null
  const empty = Object.keys(context).length === 0
  return (
    <>
      <Box title='Context sent with the request'>
        <div className='px-4 pt-1 pb-3'>
          {empty ? (
            <p className='m-0 py-2 text-[12.5px] text-subtle'>No context was attached.</p>
          ) : (
            <>
              <div className='my-2 flex flex-wrap items-center justify-between gap-2'>
                <span className='text-[12.5px] text-muted-foreground'>
                  {taken ? `Taken ${taken}` : ''}
                </span>
                <CopyJsonButton context={context} />
              </div>
              <ContextView context={context} />
            </>
          )}
        </div>
      </Box>
      {ticket.type === 'dep' && dataPlaneTarget ? (
        <Box title='Staff'>
          <div className='grid gap-2.5 p-4'>
            <Button size='sm' asChild>
              <NavLink dest={dataPlaneTarget}>Open the data plane</NavLink>
            </Button>
          </div>
        </Box>
      ) : null}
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
          <Thread ticket={ticket} />
          {ticket.status === 'done' ? (
            <Callout tone='ok' icon='okc'>
              This request is resolved. Reply to reopen it.
            </Callout>
          ) : null}
          <ReplyBox staff={staff} onReply={props.onReply} />
        </div>
        <div className='grid content-start gap-6'>
          {staff ? (
            <StaffPanels ticket={ticket} dataPlaneTarget={props.dataPlaneTarget} />
          ) : (
            <CustomerDetails ticket={ticket} />
          )}
        </div>
      </div>
    </>
  )
}
