import { Box } from '@/components/mockup'
import { Switch } from '@/components/ui/switch'

import { SelectField, Subtle } from './form'

type AgentAccessBoxProps = {
  ready: boolean
  enabled: boolean
  realm: string
  realms: ReadonlyArray<readonly [string, string]>
  lines: ReadonlyArray<string>
  saving: boolean
  onEnabled: (value: boolean) => void
  onRealm: (realm: string) => void
}

export function AgentAccessBox(props: AgentAccessBoxProps) {
  return (
    <Box
      title='Agent access'
      actions={
        <label className='flex items-center gap-2 text-[13px] text-muted-foreground'>
          Let agents connect over MCP
          <Switch
            checked={props.enabled}
            disabled={props.saving || !props.ready}
            onCheckedChange={props.onEnabled}
          />
        </label>
      }
    >
      <div className='grid gap-2 p-4'>
        {props.ready && props.enabled ? (
          <SelectField
            label='Realm'
            value={props.realm}
            options={props.realms}
            onChange={props.onRealm}
            hint='Agents sign in through this realm.'
          />
        ) : null}
        {props.lines.map((line) => (
          <Subtle key={line}>{line}</Subtle>
        ))}
      </div>
    </Box>
  )
}
