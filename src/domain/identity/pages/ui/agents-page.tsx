import type { ComponentProps, ReactNode } from 'react'

import { Box, DataTable, Icon, PageHeader, Pagination, StatusDot } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { SIM_AGENTS, SIM_TOOLS } from '../../data/constants'
import type { DecisionRow } from '../../adapters/decision'
import { DECISIONS } from '../../lib/policy'
import type { PolicyEntry, SimInput, SimResult, SimWhen } from '../../types'
import { AgentAccessBox } from './agent-access-box'
import { AgentClientsBox } from './agent-clients-box'
import { AgentServersBox } from './agent-servers-box'
import { Mono, SelectField, Sub, Subtle } from './form'
import { PolicySentence } from './policy-sentence'

type AgentsPageProps = {
  policies: PolicyEntry[]
  offset: number
  total: number
  page: number
  pageSize: number
  sim: SimInput
  result: SimResult
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onSim: (patch: Partial<SimInput>) => void
  onCedar: (policy: PolicyEntry) => void
  onConnect: () => void
  onNewPolicy: () => void
  policiesStatus?: ReactNode
  decisions?: ReadonlyArray<DecisionRow>
  decisionsStatus?: ReactNode
  access: ComponentProps<typeof AgentAccessBox>
  clients: ComponentProps<typeof AgentClientsBox>
  servers: ComponentProps<typeof AgentServersBox>
}

const WHEN_OPTIONS: ReadonlyArray<readonly [SimWhen, string]> = [
  ['wk', 'Tuesday 10:00'],
  ['we', 'Saturday 23:00'],
]

export function AgentsPage(props: AgentsPageProps) {
  const { policies, offset, sim, result } = props
  return (
    <>
      <PageHeader
        title='Agents'
        description='AI agents call acme-prod over MCP. Every call is denied unless a policy permits it; a forbid policy always wins.'
        actions={
          <>
            <Button onClick={props.onConnect}>Connect agent</Button>
            <Button variant='pri' onClick={props.onNewPolicy}>
              <Icon name='plus' />
              New policy
            </Button>
          </>
        }
      />
      <div className='grid grid-cols-[minmax(0,1fr)_360px] gap-6 max-lg:grid-cols-1'>
        <div className='grid content-start gap-6'>
          <AgentAccessBox {...props.access} />
          <AgentClientsBox {...props.clients} />
          <AgentServersBox {...props.servers} />
          <Box
            title='Policies'
            actions={
              <span className='text-[13px] text-muted-foreground'>Evaluated top to bottom</span>
            }
          >
            {props.policiesStatus ??
              policies.map((p, i) => (
                <div
                  key={p.id}
                  className='grid grid-cols-[64px_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border px-4 py-3.5 last:border-b-0'
                >
                  <span
                    className={cn(
                      'font-mono text-xs',
                      p.effect === 'permit' ? 'text-ok' : 'text-er'
                    )}
                  >
                    {p.effect}
                  </span>
                  <div>
                    <PolicySentence segments={p.segments} />
                    <Sub>
                      #{offset + i + 1} · {p.note}
                    </Sub>
                  </div>
                  <Button size='sm' variant='ghost' onClick={() => props.onCedar(p)}>
                    View Cedar
                  </Button>
                </div>
              ))}
            <Pagination
              page={props.page}
              pageSize={props.pageSize}
              total={props.total}
              onPageChange={props.onPage}
              onPageSizeChange={props.total > 10 ? props.onPageSize : undefined}
            />
          </Box>
          <Box title='Decisions'>
            {props.decisionsStatus ?? (
              <DataTable
                rows={[...(props.decisions ?? DECISIONS)]}
                rowKey={(d) => ('key' in d ? d.key : `${d.agent}${d.tool}${d.time}`)}
                columns={[
                  { key: 'agent', header: 'Agent', cell: (d) => d.agent },
                  { key: 'tool', header: 'Tool', cell: (d) => <Mono>{d.tool}</Mono> },
                  {
                    key: 'decision',
                    header: 'Decision',
                    cell: (d) => <StatusDot tone={d.tone}>{d.label}</StatusDot>,
                  },
                  {
                    key: 'time',
                    header: 'Time',
                    align: 'right',
                    hideOnMobile: true,
                    cell: (d) => <Subtle>{d.time}</Subtle>,
                  },
                ]}
              />
            )}
          </Box>
        </div>
        <Box title='Test a call'>
          <div className='p-4'>
            <SelectField
              label='Agent'
              value={sim.agent}
              options={SIM_AGENTS.map((a) => [a, a] as const)}
              onChange={(agent) => props.onSim({ agent })}
            />
            <SelectField
              label='Tool'
              value={sim.tool}
              options={SIM_TOOLS.map((t) => [t, t] as const)}
              onChange={(tool) => props.onSim({ tool })}
            />
            <SelectField
              label='When'
              value={sim.when}
              options={WHEN_OPTIONS}
              onChange={(when) => props.onSim({ when: when === 'we' ? 'we' : 'wk' })}
            />
            <div
              aria-live='polite'
              className={cn(
                'rounded-md px-3.5 py-3 text-[13px]',
                result.allowed ? 'bg-ok-soft' : 'bg-er-soft'
              )}
            >
              <b
                className={cn('block text-sm font-medium', result.allowed ? 'text-ok' : 'text-er')}
              >
                {result.allowed ? 'Allowed' : 'Denied'}
              </b>
              {result.why}
            </div>
          </div>
        </Box>
      </div>
    </>
  )
}
