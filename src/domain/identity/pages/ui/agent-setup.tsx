import type { ReactNode } from 'react'

import { Box, EmptyState, Icon } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { capitalize } from '../../lib/tools'

export type SetupStep = { key: 'access' | 'agent' | 'policy'; done: boolean }

export type AccessNotice = 'organisation' | 'off'

type SetupProps = {
  steps: ReadonlyArray<SetupStep>
  notice: AccessNotice | undefined
  realm: string
  orgSettings: Target
  servers: Target
  saving: boolean
  onTurnOn: () => void
  onConnect: () => void
  onNewPolicy: () => void
}

type StepText = { title: string; text: string; action: ReactNode }

function stepText(step: SetupStep, props: SetupProps): StepText {
  if (step.key === 'access') {
    return props.notice === 'organisation'
      ? {
          title: 'Turn on agent access',
          text: 'Agents are off for the whole organisation. An organisation owner turns them on in the organisation settings.',
          action: (
            <NavLink dest={props.orgSettings} className='text-13 font-medium text-brand'>
              Open organisation settings
            </NavLink>
          ),
        }
      : {
          title: 'Turn on agent access',
          text: `Lets AI agents connect to this deployment. People who use an assistant sign in through the ${props.realm} realm, which you can change in Settings.`,
          action: (
            <Button size='sm' variant='pri' disabled={props.saving} onClick={props.onTurnOn}>
              Turn on
            </Button>
          ),
        }
  }
  if (step.key === 'agent') {
    return {
      title: 'Connect an agent',
      text: 'An AI assistant such as Claude or Cursor, or a job that runs on its own.',
      action: (
        <Button size='sm' variant='pri' onClick={props.onConnect}>
          Connect agent
        </Button>
      ),
    }
  }
  return {
    title: 'Allow it to do something',
    text: 'An agent can do nothing until a policy allows it. Pick the tools it may use, and when.',
    action: (
      <Button size='sm' variant='pri' onClick={props.onNewPolicy}>
        Create a policy
      </Button>
    ),
  }
}

function StepMark({
  done,
  current,
  optional,
  index,
}: {
  done: boolean
  current: boolean
  optional?: boolean
  index: ReactNode
}) {
  return (
    <span
      className={cn(
        'grid size-6 flex-none place-items-center rounded-full border border-border-strong text-12-5 font-medium text-muted-foreground',
        current && 'border-brand bg-brand-soft text-brand',
        done && 'border-transparent bg-ok-soft text-ok',
        optional && 'border-dashed'
      )}
    >
      {done ? <Icon name='check' className='size-3.5' /> : index}
    </span>
  )
}

export function SetupChecklist(props: SetupProps) {
  const done = props.steps.filter((step) => step.done).length
  const next = props.steps.findIndex((step) => !step.done)
  return (
    <div className='mb-6'>
      <Box
        title='Get started'
        actions={
          <span className='text-13 text-muted-foreground'>
            {done} of {props.steps.length} done
          </span>
        }
      >
        {props.steps.map((step, i) => {
          const text = stepText(step, props)
          return (
            <div
              key={step.key}
              className='flex items-start gap-3 border-b border-border px-4 py-3.5 max-sm:flex-wrap'
            >
              <StepMark done={step.done} current={i === next} index={i + 1} />
              <div className='min-w-0 flex-1'>
                <div
                  className={cn(
                    'font-medium',
                    step.done && 'text-muted-foreground line-through decoration-border-strong'
                  )}
                >
                  {text.title}
                </div>
                {step.done ? null : (
                  <p className='m-0 mt-0.5 text-12-5 leading-5 text-muted-foreground'>
                    {text.text}
                  </p>
                )}
              </div>
              {i === next ? <div className='mt-0.5'>{text.action}</div> : null}
            </div>
          )
        })}
        <div className='flex items-start gap-3 px-4 py-3.5'>
          <StepMark done={false} current={false} optional index='+' />
          <div className='min-w-0 flex-1'>
            <div className='font-medium'>Optional: add your own tools</div>
            <p className='m-0 mt-0.5 text-12-5 leading-5 text-muted-foreground'>
              FerrisKey tools are built in: see users, reset passwords, sign people out. Add a tool
              server to give agents more.
            </p>
          </div>
          <NavLink
            dest={props.servers}
            className='mt-1 text-13 font-medium text-muted-foreground hover:text-foreground'
          >
            Tool servers
          </NavLink>
        </div>
      </Box>
    </div>
  )
}

type WarningProps = {
  notice: AccessNotice | undefined
  orgSettings: Target
  saving: boolean
  onTurnOn: () => void
}

export function AccessWarning({ notice, orgSettings, saving, onTurnOn }: WarningProps) {
  if (!notice) return null
  return (
    <div
      role='status'
      className='mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-wa/35 bg-wa-soft py-2.5 pr-3 pl-4 text-13'
    >
      <div className='min-w-[200px] flex-1'>
        {notice === 'organisation' ? (
          <>
            <b className='font-medium text-wa'>Agents are off for the whole organisation.</b>{' '}
            Nothing here works until an organisation owner turns them on.
          </>
        ) : (
          <>
            <b className='font-medium text-wa'>Agent access is off.</b> Agents cannot connect and
            every call is refused.
          </>
        )}
      </div>
      {notice === 'organisation' ? (
        <NavLink dest={orgSettings} className='text-13 font-medium text-brand'>
          Open organisation settings
        </NavLink>
      ) : (
        <Button size='sm' variant='pri' disabled={saving} onClick={onTurnOn}>
          Turn on
        </Button>
      )}
    </div>
  )
}

export function ToolName({ name, phrase }: { name: string; phrase: string | undefined }) {
  if (!phrase) return <span className='font-mono text-12-5 leading-5'>{name}</span>
  return (
    <>
      {capitalize(phrase)}
      <span className='block font-mono text-12-5 leading-5 text-subtle'>{name}</span>
    </>
  )
}

export function EmptyAction({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <EmptyState>
      {children}
      {action ? <div className='mt-3 flex justify-center'>{action}</div> : null}
    </EmptyState>
  )
}
