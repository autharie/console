import { useAgentServers, useChangeAgentServer, useRegisterAgentServer } from '@/api/identity.api'
import { closeLayer, toast } from '@/components/mockup/layer'

import { slugMessage, urlMessage } from '../../../adapters/agent-server'
import { messageOf } from '../../../lib/errors'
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
    toast(`${values.name.trim()} registered`)
  }

  return (
    <SheetShell
      sheetKey='registerserver'
      title='Register an MCP server'
      footer={
        <SubmitFooter
          label={register.isPending ? 'Registering…' : 'Register server'}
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
        label='Slug'
        placeholder='crm'
        hint='Cannot change later. Lowercase letters, digits and dashes.'
        value={values.slug}
        error={errors.slug}
        onChange={(v) => set('slug', v)}
      />
      <TextField
        label='URL'
        placeholder='https://crm.example.com/mcp'
        hint='A public https:// URL without user name or password.'
        value={values.url}
        error={errors.url}
        onChange={(v) => set('url', v)}
      />
      <SwitchBox>
        <SwitchRow
          label='Enabled'
          sub='Agents can call its tools through the gateway.'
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
      title={`Edit ${server.name}`}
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
        label='Slug'
        hint='The slug cannot change.'
        value={server.slug}
        onChange={() => undefined}
      />
      <TextField
        label='URL'
        hint='A public https:// URL without user name or password.'
        value={values.url}
        error={errors.url}
        onChange={(v) => set('url', v)}
      />
      <SwitchBox>
        <SwitchRow
          label='Enabled'
          sub='Agents can call its tools through the gateway.'
          checked={values.enabled}
          onChange={(v) => set('enabled', v)}
        />
      </SwitchBox>
    </SheetShell>
  )
}
