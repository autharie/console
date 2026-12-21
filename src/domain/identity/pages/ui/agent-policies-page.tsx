import type { ReactNode } from 'react'

import { Box, Icon, PageHeader, Pagination, Tag } from '@/components/mockup'
import { Button } from '@/components/ui/button'
import type { PolicySegment } from '@/domain/shared/types'
import { cn } from '@/lib/utils'

import type { SimInput, SimResult, SimWhen } from '../../types'
import { EmptyAction } from './agent-setup'
import { SelectField, Sub } from './form'
import { PolicySentence } from './policy-sentence'

export type PolicyLine = {
  id: string
  number: number
  effect: 'permit' | 'forbid'
  segments: PolicySegment[]
  note: string
}

type AgentPoliciesPageProps = {
  top: ReactNode
  lines: ReadonlyArray<PolicyLine>
  status?: ReactNode
  page: number
  pageSize: number
  total: number
  agents: ReadonlyArray<readonly [string, string]>
  tools: ReadonlyArray<readonly [string, string]>
  sim: SimInput
  result: SimResult | undefined
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  onSim: (patch: Partial<SimInput>) => void
  onOpen: (id: string) => void
  onNewPolicy: () => void
}

const WHEN_OPTIONS: ReadonlyArray<readonly [SimWhen, string]> = [
  ['wk', 'Tuesday 10:00'],
  ['we', 'Saturday 23:00'],
]

function TryACall(props: AgentPoliciesPageProps) {
  const { sim, result } = props
  return (
    <div className='sticky top-[68px]'>
      <Box title='Try a call'>
        <div className='p-4'>
          <p className='m-0 mb-4 text-12-5 leading-5 text-muted-foreground'>
            Check whether an agent would be allowed to use a tool, before it tries.
          </p>
          <SelectField
            label='Agent'
            value={sim.agent}
            options={props.agents}
            onChange={(agent) => props.onSim({ agent })}
          />
          <SelectField
            label='Tool'
            value={sim.tool}
            options={props.tools}
            onChange={(tool) => props.onSim({ tool })}
          />
          <SelectField
            label='When'
            value={sim.when}
            options={WHEN_OPTIONS}
            onChange={(when) => props.onSim({ when: when === 'we' ? 'we' : 'wk' })}
          />
          {result ? (
            <div
              aria-live='polite'
              className={cn(
                'rounded-md px-3.5 py-3 text-13',
                result.allowed ? 'bg-ok-soft' : 'bg-er-soft'
              )}
            >
              <b
                className={cn('block text-sm font-medium', result.allowed ? 'text-ok' : 'text-er')}
              >
                {result.allowed ? 'Allowed' : 'Refused'}
              </b>
              {result.why}
            </div>
          ) : null}
        </div>
      </Box>
    </div>
  )
}

export function AgentPoliciesPage(props: AgentPoliciesPageProps) {
  const empty = !props.status && props.total === 0
  return (
    <>
      <PageHeader
        title='Policies'
        description='A policy says which agent may use which tool, and when. Nothing is allowed until a policy allows it, and a Deny always wins over an Allow.'
        actions={
          empty ? null : (
            <Button variant='pri' onClick={props.onNewPolicy}>
              <Icon name='plus' />
              New policy
            </Button>
          )
        }
      />
      {props.top}
      {empty ? (
        <Box>
          <EmptyAction
            action={
              <Button variant='pri' onClick={props.onNewPolicy}>
                <Icon name='plus' />
                Create a first policy
              </Button>
            }
          >
            Nothing is allowed yet. Agents are refused everything until a policy allows it.
          </EmptyAction>
        </Box>
      ) : (
        <div className='grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6 max-lg:grid-cols-1'>
          <Box
            title={`${props.total} ${props.total === 1 ? 'policy' : 'policies'}`}
            actions={
              <span className='text-13 text-muted-foreground'>A deny wins over an allow</span>
            }
          >
            {props.status ??
              props.lines.map((line) => (
                <button
                  key={line.id}
                  type='button'
                  onClick={() => props.onOpen(line.id)}
                  className='grid w-full cursor-pointer grid-cols-[48px_minmax(0,1fr)_auto] items-baseline gap-3 border-0 border-b border-border bg-transparent px-4 py-3.5 text-left last:border-b-0 hover:bg-surface'
                >
                  <span className='flex justify-center'>
                    <Tag tone={line.effect === 'permit' ? 'ok' : 'er'}>
                      {line.effect === 'permit' ? 'Allow' : 'Deny'}
                    </Tag>
                  </span>
                  <span className='min-w-0'>
                    <PolicySentence segments={line.segments} />
                    <Sub>
                      Policy #{line.number} · {line.note}
                    </Sub>
                  </span>
                  <Icon name='chev' className='self-center text-muted-foreground' />
                </button>
              ))}
            <Pagination
              page={props.page}
              pageSize={props.pageSize}
              total={props.total}
              onPageChange={props.onPage}
              onPageSizeChange={props.total > 10 ? props.onPageSize : undefined}
            />
          </Box>
          {props.agents.length ? <TryACall {...props} /> : null}
        </div>
      )}
    </>
  )
}
