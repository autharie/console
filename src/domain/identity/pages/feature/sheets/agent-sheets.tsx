import type { ReactNode } from 'react'

import {
  useAgentClients,
  useAgentServers,
  useAgentSettings,
  useCreateAutonomousAgent,
  useCreatePolicy,
  useIdentityPolicies,
  useStoredPolicy,
  useUpdatePolicy,
  useRotateAutonomousSecret,
} from '@/api/identity.api'
import { Callout, CopyButton, Field, SectionTitle, Tag } from '@/components/mockup'
import { closeLayer, openSheetByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { canEditPolicy, policyFormOf, type PolicyForm } from '../../../adapters/policy-edit'
import { clientMatches } from '../../../adapters/agent-client'
import { messageOf } from '../../../lib/errors'
import { cedarOf, policySegments, WEEKDAY_HOURS } from '../../../lib/policy'
import { capitalize, phraseLookup, toolGroups } from '../../../lib/tools'
import { isAgentName } from '../../../lib/text'
import {
  ChipPicker,
  CodeBlock,
  OptionCards,
  SelectField,
  Spacer,
  Subtle,
  TextField,
} from '../../ui/form'
import { PolicySentence } from '../../ui/policy-sentence'
import { usePolicyActions } from '../confirms'
import { checkRules, reportErrors, useFields } from '../form-state'
import { CloseFooter, SheetShell, SubmitFooter } from '../sheet-kit'

const EFFECTS = [
  { value: 'permit', label: 'Allow', hint: 'Lets the calls through' },
  { value: 'forbid', label: 'Deny', hint: 'Always wins over an allow' },
] as const

const WHEN_OPTIONS = [
  ['any', 'At any time'],
  ['wk', `Only ${WEEKDAY_HOURS}`],
] as const

function usePolicyWords() {
  const clients = useAgentClients().data?.rows ?? []
  const groups = toolGroups(useAgentServers().data ?? [])
  const phrase = phraseLookup(groups)
  const agentName = (id: string) => clients.find((row) => clientMatches(row, id))?.name ?? id
  return { clients, groups, phrase, agentName, words: { tool: phrase, agent: agentName } }
}

type PolicyFormState = ReturnType<typeof usePolicyForm>

function usePolicyForm(initial: PolicyForm) {
  const fields = useFields(initial)
  const { values } = fields
  const match = { agent: values.agent, tools: values.tools, weekdayHours: values.when === 'wk' }
  const check = () =>
    reportErrors(
      checkRules([
        { key: 'tools', value: values.tools.join(','), message: 'Pick at least one tool' },
      ]),
      fields.setErrors
    )
  return {
    ...fields,
    match,
    bare: values.when === 'wk' ? match : { agent: values.agent, tools: values.tools },
    check,
  }
}

function PolicyFormBody({ form }: { form: PolicyFormState }) {
  const { values, set, errors, match } = form
  const { clients, groups, phrase, words } = usePolicyWords()
  const agents: Array<readonly [string, string]> = [
    ...clients.map((row) => [row.id, row.name] as const),
    ['*', 'Any agent'],
  ]
  if (!agents.some(([id]) => id === values.agent)) agents.unshift([values.agent, values.agent])
  const known = new Set(groups.flatMap((group) => group.tools.map((tool) => tool.name)))
  const others = values.tools.filter((tool) => !known.has(tool))
  const pickers = [
    ...groups.map((group) => ({
      key: group.key,
      label: group.label,
      names: group.tools.map((t) => t.name),
    })),
    ...(others.length ? [{ key: 'other', label: 'Other tools', names: others }] : []),
  ]
  const labelOf = (name: string) => capitalize(phrase(name) ?? name)
  return (
    <>
      <OptionCards
        label='Effect'
        value={values.effect}
        options={EFFECTS}
        onChange={(v) => set('effect', v)}
      />
      <SelectField
        label='Agent'
        value={values.agent}
        options={agents}
        onChange={(v) => set('agent', v)}
        hint={
          clients.length
            ? undefined
            : 'No agent is connected yet. Any agent applies to the ones that connect later.'
        }
      />
      {pickers.map((picker, i) => (
        <ChipPicker
          key={picker.key}
          label={i === 0 ? `Tools: ${picker.label}` : picker.label}
          options={picker.names}
          value={values.tools.filter((tool) => picker.names.includes(tool))}
          error={i === 0 ? errors.tools : undefined}
          labelOf={labelOf}
          onChange={(picked) =>
            set('tools', [
              ...values.tools.filter((tool) => !picker.names.includes(tool)),
              ...picked,
            ])
          }
        />
      ))}
      <SelectField
        label='When'
        value={values.when}
        options={WHEN_OPTIONS}
        onChange={(v) => set('when', v === 'wk' ? 'wk' : 'any')}
      />
      <SectionTitle title='Reads as' />
      <div className='rounded-lg border border-border bg-background p-4'>
        {values.tools.length ? (
          <PolicySentence segments={policySegments(values.effect, match, words)} />
        ) : (
          <Subtle>Pick at least one tool.</Subtle>
        )}
      </div>
      {values.tools.length ? (
        <details className='mt-6'>
          <summary className='cursor-pointer text-13 text-muted-foreground hover:text-foreground'>
            Show the code (Cedar)
          </summary>
          <div className='mt-3'>
            <CodeBlock>{cedarOf(values.effect, match)}</CodeBlock>
          </div>
        </details>
      ) : null}
    </>
  )
}

function NewPolicyForm({ initial }: { initial: PolicyForm }) {
  const count = useIdentityPolicies().data?.length ?? 0
  const create = useCreatePolicy()
  const form = usePolicyForm(initial)

  const submit = async () => {
    if (form.check()) return
    try {
      await create.mutateAsync({ effect: form.values.effect, match: form.bare })
    } catch (error) {
      toast(messageOf(error))
      return
    }
    closeLayer()
    toast(`Policy #${count + 1} added`)
  }

  return (
    <SheetShell
      sheetKey='newpolicy'
      title='New policy'
      footer={<SubmitFooter label='Add policy' onSubmit={submit} disabled={create.isPending} />}
    >
      <PolicyFormBody form={form} />
    </SheetShell>
  )
}

export function NewPolicySheet({ agent }: { agent?: string }) {
  const clients = useAgentClients()
  if (clients.isLoading) return null
  const first = clients.data?.rows[0]?.id
  return (
    <NewPolicyForm
      initial={{ effect: 'permit', agent: agent || first || '*', tools: [], when: 'any' }}
    />
  )
}

function EditPolicyForm({ id, initial }: { id: string; initial: PolicyForm }) {
  const update = useUpdatePolicy()
  const index = useIdentityPolicies().data?.findIndex((p) => p.id === id) ?? -1
  const form = usePolicyForm(initial)

  const submit = async () => {
    if (form.check()) return
    try {
      await update.mutateAsync({ id, form: form.values })
    } catch (error) {
      toast(messageOf(error))
      return
    }
    closeLayer()
    toast(`Policy #${index + 1} updated`)
  }

  return (
    <SheetShell
      sheetKey={`editpolicy:${id}`}
      title={`Edit policy #${index + 1}`}
      footer={<SubmitFooter label='Save policy' onSubmit={submit} disabled={update.isPending} />}
    >
      <PolicyFormBody form={form} />
    </SheetShell>
  )
}

export function EditPolicySheet({ id }: { id: string }) {
  const stored = useStoredPolicy(id).data
  const initial = stored ? policyFormOf(stored) : null
  if (!initial) return null
  return <EditPolicyForm id={id} initial={initial} />
}

export function CedarSheet({ id }: { id: string }) {
  const policies = useIdentityPolicies().data
  const index = policies?.findIndex((p) => p.id === id) ?? -1
  const policy = policies?.[index]
  const stored = useStoredPolicy(id).data
  const editable = stored ? canEditPolicy(stored) : false
  const { words } = usePolicyWords()
  const actions = usePolicyActions(
    (policyId) => policies?.findIndex((p) => p.id === policyId) ?? -1
  )
  if (!policy) return null
  return (
    <SheetShell
      sheetKey={`cedar:${id}`}
      title={
        <>
          Policy #{index + 1}{' '}
          <Tag tone={policy.effect === 'forbid' ? 'er' : 'ok'}>
            {policy.effect === 'forbid' ? 'Deny' : 'Allow'}
          </Tag>
        </>
      }
      footer={
        <CloseFooter
          left={
            <>
              <Button variant='outlineDanger' onClick={() => actions.confirmDelete(policy)}>
                Delete policy
              </Button>
              {editable ? (
                <Button onClick={() => openSheetByKey(`editpolicy:${id}`)}>Edit policy</Button>
              ) : null}
            </>
          }
        />
      }
    >
      <div className='mb-4 rounded-lg border border-border bg-background p-4'>
        <PolicySentence
          segments={
            policy.match.agent
              ? policySegments(policy.effect, policy.match, words)
              : policy.segments
          }
        />
      </div>
      <p className='m-0 mb-6 text-[13px] text-subtle'>{policy.note}</p>
      <SectionTitle
        title='Code'
        description='Written for you in Cedar. This is the text FerrisKey stores and checks every call against.'
      />
      <CodeBlock>{cedarOf(policy.effect, policy.match)}</CodeBlock>
      {stored && !editable ? (
        <Subtle>This policy was written outside the console, so it cannot be edited here.</Subtle>
      ) : null}
    </SheetShell>
  )
}

const CONNECT_MODES = [
  { value: 'person', label: 'A person', hint: 'An assistant such as Claude or Cursor' },
  { value: 'itself', label: 'Itself', hint: 'A job or a backend that runs on its own' },
] as const

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className='mt-6 mb-2 text-13 font-medium first:mt-0'>{title}</div>
      <div className='text-13 text-muted-foreground'>{children}</div>
    </>
  )
}

function ForAPerson() {
  const settings = useAgentSettings()
  const approval = useAgentClients().data?.approvalRequired ?? true
  const mcpUrl = settings.data?.mcp_url
  return (
    <>
      <Step title='1. Give the agent this address'>
        {mcpUrl ? (
          <CopyButton value={mcpUrl} strong onCopied={() => toast('Copied')} />
        ) : settings.isLoading ? (
          'Loading…'
        ) : (
          'Not available until agent access is turned on, in Settings.'
        )}
      </Step>
      <Step title='2. Sign in when it asks'>
        The agent registers itself, then asks the person to sign in
        {settings.data?.realm ? ` through the ${settings.data.realm} realm` : ''}.
      </Step>
      <Step title='3. Approve it here'>
        {approval
          ? 'It shows up in Agents as waiting for approval. It can do nothing until you approve it and a policy allows it.'
          : 'Approval is off: it is approved at once. It still needs a policy to do anything.'}
      </Step>
    </>
  )
}

export function ConnectAgentSheet() {
  const { values, set, errors, setErrors } = useFields({
    mode: 'person' as 'person' | 'itself',
    name: '',
  })
  const create = useCreateAutonomousAgent()

  const submit = async () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits and dashes',
        test: isAgentName,
      },
    ])
    if (reportErrors(found, setErrors)) return
    try {
      await create.mutateAsync({ name: values.name })
      toast(`${values.name} created`)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const created = create.data
  const itself = values.mode === 'itself'
  return (
    <SheetShell
      sheetKey='connectagent'
      title='Connect an agent'
      footer={
        itself && !created ? (
          <SubmitFooter
            label={create.isPending ? 'Creating…' : 'Create agent'}
            onSubmit={submit}
            disabled={create.isPending}
          />
        ) : (
          <>
            <Spacer />
            <Button variant='pri' onClick={closeLayer}>
              Done
            </Button>
          </>
        )
      }
    >
      {created ? (
        <>
          <Callout tone='ok' icon='okc' className='mb-6'>
            <b className='font-medium'>{values.name}</b> is created. Give these values to the
            developer who sets up the job. Copy the secret now: it is shown once.
          </Callout>
          <Field label='Client ID'>
            <div>
              <CopyButton value={created.clientId} strong onCopied={() => toast('Copied')} />
            </div>
          </Field>
          <Field label='Client secret'>
            <div>
              <CopyButton value={created.secret} strong onCopied={() => toast('Copied')} />
            </div>
          </Field>
          <Field label='Request a token'>
            <CodeBlock>
              {`curl ${created.tokenUrl} \\\n  -d grant_type=client_credentials \\\n  -d client_id=${created.clientId} \\\n  -d client_secret=$CLIENT_SECRET`}
            </CodeBlock>
          </Field>
          <Callout
            tone='neutral'
            icon='info'
            actions={
              <Button size='sm' onClick={() => openSheetByKey(`newpolicy:${created.clientId}`)}>
                Allow something
              </Button>
            }
          >
            It can do nothing until a policy allows it.
          </Callout>
        </>
      ) : (
        <>
          <OptionCards
            label='Who does it act for?'
            value={values.mode}
            options={CONNECT_MODES}
            onChange={(v) => set('mode', v)}
          />
          {itself ? (
            <>
              <TextField
                label='Name'
                placeholder='invoice-reminders'
                hint='Shown in the activity and in policies. Lowercase letters, digits and dashes.'
                value={values.name}
                error={errors.name}
                onChange={(v) => set('name', v)}
              />
              <Subtle>The secret is shown once, on the next screen.</Subtle>
            </>
          ) : (
            <ForAPerson />
          )}
        </>
      )}
    </SheetShell>
  )
}

export function RotateAgentSheet({ clientId }: { clientId: string }) {
  const rows = useAgentClients().data?.rows
  const name = rows?.find((row) => row.id === clientId)?.name ?? clientId
  const rotate = useRotateAutonomousSecret()

  const submit = async () => {
    try {
      await rotate.mutateAsync({ clientId })
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const done = () => {
    rotate.reset()
    closeLayer()
  }

  const rotated = rotate.data
  return (
    <SheetShell
      sheetKey={`rotateagent:${clientId}`}
      title={`New secret for ${name}`}
      footer={
        rotated ? (
          <>
            <Spacer />
            <Button variant='pri' onClick={done}>
              Done
            </Button>
          </>
        ) : (
          <SubmitFooter
            label={rotate.isPending ? 'Creating…' : 'Create new secret'}
            onSubmit={submit}
            disabled={rotate.isPending}
          />
        )
      }
    >
      {rotated ? (
        <>
          <Callout tone='ok' icon='okc' className='mb-6'>
            <b className='font-medium'>{name}</b> has a new secret. Copy it now: it is shown once.
          </Callout>
          <Field label='Client ID'>
            <div>
              <CopyButton value={rotated.clientId} strong onCopied={() => toast('Copied')} />
            </div>
          </Field>
          <Field label='New client secret'>
            <div>
              <CopyButton value={rotated.secret} strong onCopied={() => toast('Copied')} />
            </div>
          </Field>
        </>
      ) : (
        <Callout tone='wa' icon='tri'>
          A new secret is created for <b className='font-medium'>{name}</b> and the current one
          stops working at once. The job fails until it is given the new one.
        </Callout>
      )}
    </SheetShell>
  )
}
