import type { ReactNode } from 'react'

import { Box, PageHeader } from '@/components/mockup'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Subtle } from './form'

type AgentSettingsPageProps = {
  top: ReactNode
  ready: boolean
  organisationOn: boolean
  enabled: boolean
  realm: string
  realms: ReadonlyArray<readonly [string, string]>
  statusLines: ReadonlyArray<string>
  approvalRequired: boolean
  approvalReady: boolean
  saving: boolean
  switching: boolean
  onEnabled: (value: boolean) => void
  onRealm: (realm: string) => void
  onApprovalRequired: (value: boolean) => void
}

function Row({ title, text, control }: { title: string; text: ReactNode; control: ReactNode }) {
  return (
    <div className='flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0 max-sm:flex-wrap'>
      <div className='min-w-0 flex-1'>
        <div className='font-medium'>{title}</div>
        <div className='mt-0.5 text-12-5 leading-5 text-muted-foreground'>{text}</div>
      </div>
      {control}
    </div>
  )
}

export function AgentSettingsPage(props: AgentSettingsPageProps) {
  const canEdit = props.ready && props.organisationOn
  return (
    <>
      <PageHeader
        title='Settings'
        description='Whether agents can connect to this deployment, and how new ones are let in.'
      />
      {props.top}
      <Box>
        <Row
          title='Let agents connect'
          text={
            <>
              {props.enabled
                ? 'On. Agents can connect. Policies decide what they can do.'
                : 'Off. Agents cannot connect and every call is refused.'}
              {props.statusLines.map((line) => (
                <span key={line} className='block'>
                  <Subtle>{line}</Subtle>
                </span>
              ))}
            </>
          }
          control={
            <Switch
              aria-label='Let agents connect'
              checked={props.enabled}
              disabled={props.saving || !canEdit}
              onCheckedChange={props.onEnabled}
            />
          }
        />
        <Row
          title='Sign-in realm'
          text='People who use an assistant sign in through this realm.'
          control={
            <Select
              value={props.realm}
              onValueChange={props.onRealm}
              disabled={props.saving || !canEdit || !props.enabled}
            >
              <SelectTrigger aria-label='Sign-in realm' size='sm' className='w-[200px]'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {props.realms.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          }
        />
        <Row
          title='Require approval for new agents'
          text={
            props.approvalRequired
              ? 'On. A new agent waits until someone here approves it.'
              : 'Off. A new agent is approved at once. Policies still decide what it can do.'
          }
          control={
            <Switch
              aria-label='Require approval for new agents'
              checked={props.approvalRequired}
              disabled={props.switching || !props.approvalReady}
              onCheckedChange={props.onApprovalRequired}
            />
          }
        />
      </Box>
    </>
  )
}
