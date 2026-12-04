import {
  useAgentClients,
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
import { AGENT_TOOLS, POLICY_AGENTS } from '../../../data/constants'
import { messageOf } from '../../../lib/errors'
import { cedarOf, policySegments } from '../../../lib/policy'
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
  { value: 'permit', label: 'Permit', hint: 'Allows the calls' },
  { value: 'forbid', label: 'Forbid', hint: 'Always wins over a permit' },
] as const

const WHEN_OPTIONS = [
  ['any', 'At any time'],
  ['wk', 'Weekdays 08:00–19:00'],
] as const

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
        options={POLICY_AGENTS}
        onChange={(v) => set('agent', v)}
      />
      <ChipPicker
        label='Tools'
        options={AGENT_TOOLS}
        value={values.tools}
        error={errors.tools}
        onChange={(v) => set('tools', v)}
      />
      <SelectField
        label='When'
        value={values.when}
        options={WHEN_OPTIONS}
        onChange={(v) => set('when', v === 'wk' ? 'wk' : 'any')}
      />
      <SectionTitle title='Reads as' />
      <div className='rounded-lg border border-border bg-background p-4'>
        {values.tools.length ? (
          <PolicySentence segments={policySegments(values.effect, match)} />
        ) : (
          <Subtle>Pick at least one tool.</Subtle>
        )}
      </div>
      {values.tools.length ? (
        <>
          <SectionTitle title='Cedar' description='Generated from the fields above.' />
          <CodeBlock>{cedarOf(values.effect, match)}</CodeBlock>
        </>
      ) : null}
    </>
  )
}

const NEW_POLICY: PolicyForm = {
  effect: 'permit',
  agent: 'support-bot',
  tools: ['users.read'],
  when: 'any',
}

export function NewPolicySheet() {
  const count = useIdentityPolicies().data?.length ?? 0
  const create = useCreatePolicy()
  const form = usePolicyForm(NEW_POLICY)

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
          <Tag tone={policy.effect === 'forbid' ? 'er' : 'ok'}>{policy.effect}</Tag>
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
        <PolicySentence segments={policy.segments} />
      </div>
      <CodeBlock>{cedarOf(policy.effect, policy.match)}</CodeBlock>
      <p className='m-0 mt-3 text-[13px] text-subtle'>{policy.note}</p>
      {stored && !editable ? (
        <Subtle>This policy was written outside the builder, so it cannot be edited here.</Subtle>
      ) : null}
    </SheetShell>
  )
}

export function ConnectAgentSheet() {
  const { values, set, errors, setErrors } = useFields({ name: '', origin: 'any' })
  const settings = useAgentSettings()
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
      toast(`Key created for ${values.name}`)
    } catch (error) {
      toast(messageOf(error))
    }
  }

  const mcpUrl = settings.data?.mcp_url
  const endpoint = (
    <Field label='MCP endpoint' hint='The agent talks to this URL over MCP.'>
      <div>
        {mcpUrl ? (
          <CopyButton value={mcpUrl} strong onCopied={() => toast('Copied')} />
        ) : (
          <Subtle>
            {settings.isLoading ? 'Loading…' : 'Not available until agents are enabled.'}
          </Subtle>
        )}
      </div>
    </Field>
  )

  const created = create.data
  return (
    <SheetShell
      sheetKey='connectagent'
      title='Connect an agent'
      footer={
        created ? (
          <>
            <Spacer />
            <Button variant='pri' onClick={closeLayer}>
              Done
            </Button>
          </>
        ) : (
          <SubmitFooter
            label={create.isPending ? 'Creating…' : 'Create key'}
            onSubmit={submit}
            disabled={create.isPending}
          />
        )
      }
    >
      {endpoint}
      {created ? (
        <>
          <Callout tone='ok' icon='okc' className='mb-6'>
            <b className='font-medium'>{values.name}</b> can connect. Copy the secret now: it is
            shown once.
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
              <Button size='sm' onClick={() => openSheetByKey('newpolicy')}>
                Write a policy
              </Button>
            }
          >
            Every call is denied until a policy permits it.
          </Callout>
        </>
      ) : (
        <>
          <TextField
            label='Agent name'
            placeholder='support-bot'
            hint='Shown in decisions and logs. Lowercase letters, digits and dashes.'
            value={values.name}
            error={errors.name}
            onChange={(v) => set('name', v)}
          />
          <SelectField
            label='Calls allowed from'
            value={values.origin}
            options={[
              ['any', 'Anywhere'],
              ['office', 'Office Paris only (203.0.113.0/24)'],
            ]}
            onChange={(v) => set('origin', v)}
          />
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
      title={`Rotate secret of ${name}`}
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
            label={rotate.isPending ? 'Rotating…' : 'Rotate secret'}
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
          A new secret is generated for <b className='font-medium'>{name}</b> and the old one stops
          working. Update the agent right after.
        </Callout>
      )}
    </SheetShell>
  )
}
