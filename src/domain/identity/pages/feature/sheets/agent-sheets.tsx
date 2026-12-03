import { useState } from 'react'

import { createPolicy, useIdentityPolicies } from '@/api/identity.api'
import { Callout, CopyButton, Field, SectionTitle, Tag } from '@/components/mockup'
import { closeLayer, confirmByKey, openSheetByKey, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { AGENT_TOOLS, MCP_ENDPOINT, POLICY_AGENTS } from '../../../data/constants'
import { cedarOf, policySegments } from '../../../lib/policy'
import { isAgentName, randomToken } from '../../../lib/text'
import type { PolicyEntry } from '../../../types'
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

export function NewPolicySheet() {
  const count = useIdentityPolicies().data?.length ?? 0
  const { values, set, errors, setErrors } = useFields({
    effect: 'permit' as PolicyEntry['effect'],
    agent: 'support-bot',
    tools: ['users.read'],
    when: 'any',
  })
  const match = { agent: values.agent, tools: values.tools, weekdayHours: values.when === 'wk' }
  const segments = policySegments(values.effect, match)

  const submit = async () => {
    const found = checkRules([
      { key: 'tools', value: values.tools.join(','), message: 'Pick at least one tool' },
    ])
    if (reportErrors(found, setErrors)) return
    await createPolicy({
      effect: values.effect,
      segments,
      match: values.when === 'wk' ? match : { agent: values.agent, tools: values.tools },
    })
    closeLayer()
    toast(`Policy #${count + 1} added`)
  }

  return (
    <SheetShell
      sheetKey='newpolicy'
      title='New policy'
      footer={<SubmitFooter label='Add policy' onSubmit={submit} />}
    >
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
        onChange={(v) => set('when', v)}
      />
      <SectionTitle title='Reads as' />
      <div className='rounded-lg border border-border bg-background p-4'>
        {values.tools.length ? (
          <PolicySentence segments={segments} />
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
    </SheetShell>
  )
}

export function CedarSheet({ id }: { id: string }) {
  const policies = useIdentityPolicies().data
  const index = policies?.findIndex((p) => p.id === id) ?? -1
  const policy = policies?.[index]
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
            <Button variant='outlineDanger' onClick={() => confirmByKey(`delpol:${id}`)}>
              Delete policy
            </Button>
          }
        />
      }
    >
      <div className='mb-4 rounded-lg border border-border bg-background p-4'>
        <PolicySentence segments={policy.segments} />
      </div>
      <CodeBlock>{cedarOf(policy.effect, policy.match)}</CodeBlock>
      <p className='m-0 mt-3 text-[13px] text-subtle'>{policy.note}</p>
    </SheetShell>
  )
}

export function ConnectAgentSheet() {
  const { values, set, errors, setErrors } = useFields({ name: '', origin: 'any' })
  const [key, setKey] = useState('')

  const submit = () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits and dashes',
        test: isAgentName,
      },
    ])
    if (reportErrors(found, setErrors)) return
    setKey(`mcp_${randomToken(24)}`)
    toast(`Key created for ${values.name}`)
  }

  const endpoint = (
    <Field label='MCP endpoint' hint='The agent talks to this URL over MCP.'>
      <div>
        <CopyButton value={MCP_ENDPOINT} strong onCopied={() => toast('Copied')} />
      </div>
    </Field>
  )

  return (
    <SheetShell
      sheetKey='connectagent'
      title='Connect an agent'
      footer={
        key ? (
          <>
            <Spacer />
            <Button variant='pri' onClick={closeLayer}>
              Done
            </Button>
          </>
        ) : (
          <SubmitFooter label='Create key' onSubmit={submit} />
        )
      }
    >
      {endpoint}
      {key ? (
        <>
          <Callout tone='ok' icon='okc' className='mb-6'>
            <b className='font-medium'>{values.name}</b> can connect. Copy the key now: it is shown
            once.
          </Callout>
          <Field label='Agent key'>
            <div>
              <CopyButton value={key} strong onCopied={() => toast('Copied')} />
            </div>
          </Field>
          <Field label='Client configuration'>
            <CodeBlock>
              {JSON.stringify(
                {
                  mcpServers: {
                    autharie: { url: MCP_ENDPOINT, headers: { Authorization: `Bearer ${key}` } },
                  },
                },
                null,
                2
              )}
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
