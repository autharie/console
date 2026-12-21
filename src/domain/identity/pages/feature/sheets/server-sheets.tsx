import { useAgentServers, useChangeAgentServer, useRegisterAgentServer } from '@/api/identity.api'
import { SectionTitle } from '@/components/mockup'
import { closeLayer, toast } from '@/components/mockup/layer'

import { slugMessage, urlMessage } from '../../../adapters/agent-server'
import { messageOf } from '../../../lib/errors'
import { phraseOfDescription } from '../../../lib/tools'
import { ToolName } from '../../ui/agent-setup'
import { SwitchBox, SwitchRow, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

export function RegisterServerSheet() {
  const register = useRegisterAgentServer()
  const { values, set, errors, setErrors } = useFields({
    slug: '',
    name: '',
    url: '',
    enabled: true,
  })

  const submit = async () => {
    const slug = values.slug.trim()
    const url = values.url.trim()
    const found = checkRules([
      { key: 'slug', value: slug, message: 'Required', test: (v) => !slugMessage(v) },
      { key: 'name', value: values.name, message: 'Required' },
      { key: 'url', value: url, message: 'Required', test: (v) => !urlMessage(v) },
    ])
    if (found.slug && slug) found.slug = slugMessage(slug) ?? found.slug
    if (found.url && url) found.url = urlMessage(url) ?? found.url
    if (reportErrors(found, setErrors)) return
    try {
      await register.mutateAsync({
        slug,
        name: values.name.trim(),
        url,
        enabled: values.enabled,
      })
    } catch (error) {
      toast(messageOf(error))
      return
    }
    closeLayer()
    toast(`${values.name.trim()} added. Load its tools next.`)
  }

  return (
    <SheetShell
      sheetKey='registerserver'
      title='Add a tool server'
      footer={
        <SubmitFooter
          label={register.isPending ? 'Adding…' : 'Add server'}
          onSubmit={submit}
          disabled={register.isPending}
        />
      }
    >
      <TextField
        label='Name'
        placeholder='CRM'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Short name'
        placeholder='crm'
        hint='Part of the address agents use. Cannot change later. Lowercase letters, digits and dashes.'
        value={values.slug}
        error={errors.slug}
        onChange={(v) => set('slug', v)}
      />
      <TextField
        label='Server address'
        placeholder='https://crm.example.com/mcp'
        hint='The public https:// address of an MCP server. Your developers can give it to you.'
        value={values.url}
        error={errors.url}
        onChange={(v) => set('url', v)}
      />
      <SwitchBox>
        <SwitchRow
          label='On'
          sub='Agents can use its tools.'
          checked={values.enabled}
          onChange={(v) => set('enabled', v)}
        />
      </SwitchBox>
    </SheetShell>
  )
}

export function ChangeServerSheet({ id }: { id: string }) {
  const server = useAgentServers().data?.find((row) => row.id === id)
  const change = useChangeAgentServer()
  const { values, set, errors, setErrors } = useFields({
    name: server?.name ?? '',
    url: server?.url ?? '',
    enabled: server?.enabled ?? true,
  })
  if (!server) return null

  const submit = async () => {
    const url = values.url.trim()
    const found = checkRules([
      { key: 'name', value: values.name, message: 'Required' },
      { key: 'url', value: url, message: 'Required', test: (v) => !urlMessage(v) },
    ])
    if (found.url && url) found.url = urlMessage(url) ?? found.url
    if (reportErrors(found, setErrors)) return
    try {
      await change.mutateAsync({
        serverId: id,
        body: { name: values.name.trim(), url, enabled: values.enabled },
      })
    } catch (error) {
      toast(messageOf(error))
      return
    }
    closeLayer()
    toast(`${values.name.trim()} updated`)
  }

  return (
    <SheetShell
      sheetKey={`server:${id}`}
      title={server.name}
      footer={
        <SubmitFooter
          label={change.isPending ? 'Saving…' : 'Save changes'}
          onSubmit={submit}
          disabled={change.isPending}
        />
      }
    >
      <TextField
        label='Name'
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Short name'
        hint='The short name cannot change.'
        value={server.slug}
        onChange={() => undefined}
      />
      <TextField
        label='Server address'
        hint='The public https:// address of an MCP server.'
        value={values.url}
        error={errors.url}
        onChange={(v) => set('url', v)}
      />
      <SwitchBox>
        <SwitchRow
          label='On'
          sub='Agents can use its tools.'
          checked={values.enabled}
          onChange={(v) => set('enabled', v)}
        />
      </SwitchBox>
      <SectionTitle
        title={`Tools (${server.toolList.length})`}
        description={
          server.toolList.length
            ? 'What agents can ask this server to do. Policies decide who may use each one.'
            : 'Autharie has not loaded the tools of this server yet. Use Load tools on the list.'
        }
      />
      {server.toolList.length ? (
        <div className='rounded-lg border border-border bg-background'>
          {server.toolList.map((tool) => (
            <div
              key={tool.name}
              className='border-b border-border px-3 py-2.5 text-13 last:border-b-0'
            >
              <ToolName name={tool.name} phrase={phraseOfDescription(tool.description)} />
            </div>
          ))}
        </div>
      ) : null}
    </SheetShell>
  )
}
