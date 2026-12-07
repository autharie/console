import type { ReactNode } from 'react'

import { Callout, Field, PageHeader } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { NavLink } from '@/components/shell/nav-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { Application, Deployment } from '@/domain/shared/types'
import type { Target } from '@/lib/nav'
import { cn } from '@/lib/utils'

import { CATEGORIES, SEVERITIES } from '../../data/catalog'
import type { Article } from '../../kb'
import type { Severity, TicketType } from '../../types'
import { BackLink } from './ticket-detail-view'
import { SelectField } from './select-field'

export type NewTicketDraft = {
  type: TicketType | ''
  deploymentId: string
  category: string
  severity: Severity
  appId: string
  subject: string
  body: string
}

export type NewTicketErrors = { type?: string; subject?: string; body?: string }

type NewTicketViewProps = {
  draft: NewTicketDraft
  errors: NewTicketErrors
  deployments: Deployment[]
  applications: Application[]
  articles: Article[]
  backTarget: Target
  onType: (type: TicketType) => void
  onDeployment: (id: string) => void
  onCategory: (category: string) => void
  onSeverity: (severity: Severity) => void
  onApplication: (id: string) => void
  onSubject: (subject: string) => void
  onBody: (body: string) => void
  onSend: () => void
}

type OptionCardProps = {
  active: boolean
  onClick: () => void
  title: string
  hint: string
  extra?: ReactNode
}

function OptionCard({ active, onClick, title, hint, extra }: OptionCardProps) {
  return (
    <button
      type='button'
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'focus-ring grid cursor-pointer gap-0.5 rounded-md border border-border bg-background p-3 text-left hover:border-border-strong',
        active && 'border-brand bg-brand-soft ring-1 ring-brand'
      )}
    >
      <b className='font-medium'>{title}</b>
      <small className='text-[12.5px] text-muted-foreground'>{hint}</small>
      {extra}
    </button>
  )
}

function KnowledgeHint({ articles }: { articles: Article[] }) {
  if (!articles.length) return null
  return (
    <Callout tone='in' icon='info' className='mb-4'>
      <b>This may already answer it</b>
      <ul className='mt-1.5 m-0 list-none p-0'>
        {articles.map((a) => (
          <li key={a.title} className='flex items-center gap-3 py-1.5'>
            <span className='flex-1 font-medium'>{a.title}</span>
            <Button variant='ghost' size='sm' onClick={() => toast('Opens the help article')}>
              Read
            </Button>
          </li>
        ))}
      </ul>
    </Callout>
  )
}

function DeploymentFields(props: NewTicketViewProps) {
  const { draft, deployments, applications } = props
  return (
    <>
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        <Field label='Deployment'>
          <SelectField
            label='Deployment'
            value={draft.deploymentId}
            options={deployments.map((d) => [d.id, `${d.name} · ${d.label}`] as const)}
            onChange={props.onDeployment}
          />
        </Field>
        <Field label='Category'>
          <SelectField
            label='Category'
            value={draft.category}
            options={CATEGORIES.dep}
            onChange={props.onCategory}
          />
        </Field>
      </div>
      <Field label='Severity'>
        <div className='grid grid-cols-3 gap-2 max-md:grid-cols-1'>
          {SEVERITIES.map((s) => (
            <OptionCard
              key={s.value}
              active={draft.severity === s.value}
              onClick={() => props.onSeverity(s.value)}
              title={s.label}
              hint={s.hint}
              extra={
                <span className='font-mono text-[12.5px] text-subtle'>
                  First answer within {s.sla}
                </span>
              }
            />
          ))}
        </div>
      </Field>
      <Field label='Affected application (optional)' hint='Helps us find the right logs.'>
        <SelectField
          label='Affected application'
          value={draft.appId}
          options={[['', 'Not sure or all'], ...applications.map((a) => [a.id, a.name] as const)]}
          onChange={props.onApplication}
        />
      </Field>
    </>
  )
}

export function NewTicketView(props: NewTicketViewProps) {
  const { draft, errors } = props
  const isDeployment = draft.type === 'dep'
  return (
    <div className='px-4 pt-6 pb-[calc(64px+env(safe-area-inset-bottom,0px))]'>
      <div className='mx-auto max-w-[1280px]'>
        <div className='max-w-[680px]'>
          <BackLink target={props.backTarget} />
          <div className='mt-1.5'>
            <PageHeader
              title='New support request'
              description='Tell us what you need. For a deployment, we attach its state and recent logs for you.'
            />
          </div>
          <Field label='What is it about?' error={errors.type}>
            <div className='grid grid-cols-2 gap-2 max-sm:grid-cols-1'>
              <OptionCard
                active={draft.type === 'org'}
                onClick={() => props.onType('org')}
                title='The organisation'
                hint='Billing, members, plan, security or a general question.'
              />
              <OptionCard
                active={isDeployment}
                onClick={() => props.onType('dep')}
                title='A deployment'
                hint='Something about one deployment. We attach its state for you.'
              />
            </div>
          </Field>
          {draft.type ? (
            <>
              {isDeployment ? (
                <DeploymentFields {...props} />
              ) : (
                <Field label='Category'>
                  <SelectField
                    label='Category'
                    value={draft.category}
                    options={CATEGORIES.org}
                    onChange={props.onCategory}
                  />
                </Field>
              )}
              <Field label='Subject' error={errors.subject}>
                <Input
                  value={draft.subject}
                  aria-invalid={Boolean(errors.subject)}
                  onChange={(e) => props.onSubject(e.target.value)}
                  placeholder={isDeployment ? 'What happens, in one line' : 'What do you need?'}
                />
              </Field>
              <Field label='Description' error={errors.body}>
                <Textarea
                  value={draft.body}
                  aria-invalid={Boolean(errors.body)}
                  className='min-h-[140px]'
                  onChange={(e) => props.onBody(e.target.value)}
                  placeholder={
                    isDeployment
                      ? 'What you did, what you expected, what you saw. No need to paste logs or versions: we attach them.'
                      : 'Give the details we need to answer.'
                  }
                />
              </Field>
              <KnowledgeHint articles={props.articles} />
            </>
          ) : (
            <p className='text-[13px] text-subtle'>Pick one to continue.</p>
          )}
          <div className='mt-2 flex gap-2'>
            <Button variant='pri' disabled={!draft.type} onClick={props.onSend}>
              Send request
            </Button>
            <Button asChild>
              <NavLink dest={props.backTarget}>Cancel</NavLink>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
