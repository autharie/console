import type { ReactNode } from 'react'

import { Box, DataTable, FilterBar, PageHeader, StatusDot } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Target } from '@/lib/nav'

import type { DecisionRow } from '../../adapters/decision'
import { EmptyAction, ToolName } from './agent-setup'
import { Sub, Subtle } from './form'

export type OutcomeFilter = 'all' | 'ok' | 'er'

const ALL = '__all__'

type AgentActivityPageProps = {
  top: ReactNode
  rows: ReadonlyArray<DecisionRow>
  total: number
  status?: ReactNode
  q: string
  agent: string
  outcome: OutcomeFilter
  agents: ReadonlyArray<readonly [string, string]>
  agentsPage: Target
  agentName: (id: string) => string
  phrase: (name: string) => string | undefined
  onQ: (q: string) => void
  onAgent: (agent: string) => void
  onOutcome: (outcome: OutcomeFilter) => void
}

export function AgentActivityPage(props: AgentActivityPageProps) {
  const empty = !props.status && props.total === 0
  return (
    <>
      <PageHeader
        title='Activity'
        description='Every tool an agent tried to use, and whether it was allowed. The most recent calls come first.'
      />
      {props.top}
      {props.status ? (
        <Box>{props.status}</Box>
      ) : empty ? (
        <Box>
          <EmptyAction
            action={
              <NavLink
                dest={props.agentsPage}
                className='inline-flex h-8 items-center rounded-md border border-border px-3 text-13 font-medium hover:bg-muted'
              >
                Go to Agents
              </NavLink>
            }
          >
            No activity yet. Calls show up here once an approved agent uses a tool.
          </EmptyAction>
        </Box>
      ) : (
        <>
          <FilterBar
            search={{ value: props.q, onChange: props.onQ, placeholder: 'Search by agent or tool' }}
            segmented={{
              value: props.outcome,
              onValueChange: props.onOutcome,
              options: [
                { value: 'all', label: 'All' },
                { value: 'ok', label: 'Allowed' },
                { value: 'er', label: 'Refused' },
              ],
            }}
          >
            <Select
              value={props.agent || ALL}
              onValueChange={(value) => props.onAgent(value === ALL ? '' : value)}
            >
              <SelectTrigger aria-label='Agent' size='sm' className='w-[200px]'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All agents</SelectItem>
                {props.agents.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterBar>
          <Box>
            <DataTable
              rows={[...props.rows]}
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
                { key: 'agent', header: 'Agent', cell: (d) => props.agentName(d.agent) },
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
            {props.rows.length === 0 ? (
              <div className='px-5 py-8 text-center text-[13.5px] text-muted-foreground'>
                No call matches these filters.
              </div>
            ) : null}
          </Box>
          <p className='m-0 mt-3 text-12-5 text-muted-foreground'>
            {props.rows.length} of {props.total} calls
          </p>
        </>
      )}
    </>
  )
}
