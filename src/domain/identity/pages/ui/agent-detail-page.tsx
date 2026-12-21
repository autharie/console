import { useState, type ReactNode } from 'react'

import { Box, DataTable, Icon, PageHeader, StatusBadge, StatusDot, Tag } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import type { PolicySegment } from '@/domain/shared/types'
import type { Target } from '@/lib/nav'

import type { ClientAction, ClientRow } from '../../adapters/agent-client'
import type { DecisionRow } from '../../adapters/decision'
import { EmptyAction, ToolName } from './agent-setup'
import { Mono, Sub, Subtle } from './form'
import { PolicySentence } from './policy-sentence'

export type ToolVerdict = {
  name: string
  phrase: string | undefined
  allowed: boolean
  denied: boolean
  why: string
}

export type ToolVerdictGroup = { key: string; label: string; tools: ReadonlyArray<ToolVerdict> }

export type AppliedPolicy = {
  id: string
  effect: 'permit' | 'forbid'
  segments: PolicySegment[]
  index: number
}

type AgentDetailPageProps = {
  row: ClientRow
  back: Target
  top: ReactNode
  groups: ReadonlyArray<ToolVerdictGroup>
  allowedCount: number
  total: number
  policies: ReadonlyArray<AppliedPolicy>
  recent: ReadonlyArray<DecisionRow>
  activity: Target
  phrase: (name: string) => string | undefined
  busy: boolean
  onAction: (action: ClientAction, row: ClientRow) => void
  onNewPolicy: () => void
  onPolicy: (id: string) => void
}

const ACTION_LABEL: Record<ClientAction, string> = {
  approve: 'Approve',
  block: 'Block',
  unblock: 'Unblock',
  rotate: 'New secret',
  delete: 'Delete',
}

function Actions({ row, busy, onAction }: Pick<AgentDetailPageProps, 'row' | 'busy' | 'onAction'>) {
  return (
    <>
      {row.actions.map((action) => (
        <Button
          key={action}
          variant={action === 'approve' ? 'pri' : action === 'delete' ? 'outlineDanger' : 'default'}
          disabled={busy}
          onClick={() => onAction(action, row)}
        >
          {ACTION_LABEL[action]}
        </Button>
      ))}
    </>
  )
}

function WhatItCanDo(props: AgentDetailPageProps) {
  const { row } = props
  if (row.access !== 'approved') {
    return (
      <EmptyAction
        action={
          row.access === 'pending' ? (
            <Button
              size='sm'
              variant='pri'
              disabled={props.busy}
              onClick={() => props.onAction('approve', row)}
            >
              Approve
            </Button>
          ) : (
            <Button size='sm' disabled={props.busy} onClick={() => props.onAction('unblock', row)}>
              Unblock
            </Button>
          )
        }
      >
        {row.access === 'pending'
          ? 'This agent is waiting for approval. It can do nothing until you approve it.'
          : 'This agent is blocked. Every call it makes is refused.'}
      </EmptyAction>
    )
  }
  return <ToolList {...props} />
}

function ToolList(props: AgentDetailPageProps) {
  const [all, setAll] = useState(false)
  const notable = (tool: ToolVerdict) => tool.allowed || tool.denied
  const groups = props.groups
    .map((group) => ({ ...group, tools: all ? group.tools : group.tools.filter(notable) }))
    .filter((group) => group.tools.length)
  const hidden = props.total - groups.reduce((sum, group) => sum + group.tools.length, 0)
  return (
    <>
      {groups.length ? null : (
        <EmptyAction
          action={
            <Button size='sm' variant='pri' onClick={props.onNewPolicy}>
              <Icon name='plus' />
              Allow something
            </Button>
          }
        >
          No tool is allowed for this agent yet.
        </EmptyAction>
      )}
      {groups.map((group) => (
        <div key={group.key}>
          <div className='border-b border-border bg-surface px-4 pt-2.5 pb-1.5 font-mono text-xs text-muted-foreground'>
            {group.label}
          </div>
          {group.tools.map((tool) => (
            <div
              key={tool.name}
              className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-border px-4 py-2.5 max-sm:grid-cols-1'
            >
              <div className='min-w-0'>
                <ToolName name={tool.name} phrase={tool.phrase} />
              </div>
              <div className='text-right max-sm:text-left'>
                <Tag tone={tool.allowed ? 'ok' : tool.denied ? 'er' : undefined}>
                  {tool.allowed ? 'Allowed' : 'Not allowed'}
                </Tag>
                <Sub>{tool.why}</Sub>
              </div>
            </div>
          ))}
        </div>
      ))}
      {all || hidden ? (
        <button
          type='button'
          onClick={() => setAll(!all)}
          className='w-full cursor-pointer border-0 bg-transparent px-4 py-3 text-left text-13 font-medium text-muted-foreground hover:bg-surface hover:text-foreground'
        >
          {all
            ? 'Show only the tools a policy names'
            : `Show the ${hidden} other tools, not allowed`}
        </button>
      ) : null}
    </>
  )
}

export function AgentDetailPage(props: AgentDetailPageProps) {
  const { row } = props
  return (
    <>
      <NavLink
        dest={props.back}
        className='mb-3 inline-flex items-center gap-1.5 text-13 font-medium text-muted-foreground hover:text-brand'
      >
        <Icon name='back' />
        Agents
      </NavLink>
      <PageHeader
        title={
          <>
            {row.named ? row.name : 'Unnamed agent'}
            <StatusBadge tone={row.status.tone}>{row.status.label}</StatusBadge>
          </>
        }
        description={`${row.kind}. Last seen ${row.lastSeen.toLowerCase()}.`}
        actions={<Actions row={row} busy={props.busy} onAction={props.onAction} />}
      />
      {props.top}
      <div className='grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 max-lg:grid-cols-1'>
        <div className='grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6'>
          <Box
            title='What it can do'
            actions={
              row.access === 'approved' ? (
                <span className='text-13 text-muted-foreground'>
                  {props.allowedCount} of {props.total} tools allowed, on a weekday at 10:00
                </span>
              ) : null
            }
          >
            <WhatItCanDo {...props} />
          </Box>
          <Box
            title='Recent activity'
            actions={
              props.recent.length ? (
                <NavLink
                  dest={props.activity}
                  className='text-13 font-medium text-muted-foreground hover:text-foreground'
                >
                  View all
                </NavLink>
              ) : null
            }
          >
            {props.recent.length ? (
              <DataTable
                rows={[...props.recent]}
                rowKey={(d) => d.key}
                columns={[
                  {
                    key: 'time',
                    header: 'Time',
                    shrink: true,
                    cell: (d) => (
                      <span className='whitespace-nowrap'>
                        <Subtle>{d.time}</Subtle>
                      </span>
                    ),
                  },
                  {
                    key: 'tool',
                    header: 'Tool',
                    cell: (d) => <ToolName name={d.tool} phrase={props.phrase(d.tool)} />,
                  },
                  {
                    key: 'decision',
                    header: 'Decision',
                    cell: (d) => (
                      <>
                        <StatusDot tone={d.tone}>{d.label}</StatusDot>
                        {d.reason ? <Sub>{d.reason}</Sub> : null}
                      </>
                    ),
                  },
                ]}
              />
            ) : (
              <EmptyAction>This agent has not done anything yet.</EmptyAction>
            )}
          </Box>
        </div>
        <div className='grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6'>
          <Box
            title='Policies that apply'
            actions={
              props.policies.length ? (
                <Button size='sm' variant='ghost' onClick={props.onNewPolicy}>
                  <Icon name='plus' />
                  Add
                </Button>
              ) : null
            }
          >
            {props.policies.length ? (
              props.policies.map((policy) => (
                <button
                  key={policy.id}
                  type='button'
                  onClick={() => props.onPolicy(policy.id)}
                  className='grid w-full cursor-pointer grid-cols-[48px_minmax(0,1fr)] items-baseline gap-2.5 border-0 border-b border-border bg-transparent px-4 py-3 text-left last:border-b-0 hover:bg-surface'
                >
                  <span className='flex justify-center'>
                    <Tag tone={policy.effect === 'permit' ? 'ok' : 'er'}>
                      {policy.effect === 'permit' ? 'Allow' : 'Deny'}
                    </Tag>
                  </span>
                  <span className='min-w-0'>
                    <PolicySentence segments={policy.segments} />
                    <Sub>Policy #{policy.index + 1}</Sub>
                  </span>
                </button>
              ))
            ) : (
              <EmptyAction
                action={
                  <Button size='sm' variant='pri' onClick={props.onNewPolicy}>
                    <Icon name='plus' />
                    Allow something
                  </Button>
                }
              >
                Nothing is allowed for this agent yet.
              </EmptyAction>
            )}
          </Box>
          <Box title='Details'>
            <dl className='m-0 grid grid-cols-[104px_minmax(0,1fr)] gap-x-3 gap-y-2.5 p-4 text-13'>
              <dt className='text-muted-foreground'>Type</dt>
              <dd className='m-0'>
                {row.kind}
                <Sub>{row.kindHelp}</Sub>
              </dd>
              <dt className='text-muted-foreground'>First seen</dt>
              <dd className='m-0'>{row.firstSeen}</dd>
              <dt className='text-muted-foreground'>Last seen</dt>
              <dd className='m-0'>{row.lastSeen}</dd>
            </dl>
            <details className='border-t border-border'>
              <summary className='cursor-pointer px-4 py-3 text-13 text-muted-foreground hover:text-foreground'>
                Technical details
              </summary>
              <dl className='m-0 grid grid-cols-[104px_minmax(0,1fr)] gap-x-3 gap-y-2.5 px-4 pb-4 text-13'>
                <dt className='text-muted-foreground'>Client ID</dt>
                <dd className='m-0 [overflow-wrap:anywhere]'>
                  <Mono>{row.id}</Mono>
                </dd>
                <dt className='text-muted-foreground'>Registration</dt>
                <dd className='m-0'>{row.source}</dd>
                <dt className='text-muted-foreground'>Protocol</dt>
                <dd className='m-0'>MCP, through the Autharie gateway</dd>
              </dl>
            </details>
          </Box>
        </div>
      </div>
    </>
  )
}
