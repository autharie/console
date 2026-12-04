import { Box, Callout } from '@/components/mockup'
import { NavLink } from '@/components/shell/nav-link'
import { Switch } from '@/components/ui/switch'
import type { Target } from '@/lib/nav'

import { SelectField, Subtle } from './form'

type AgentAccessBoxProps = {
  ready: boolean
  enabled: boolean
  realm: string
  realms: ReadonlyArray<readonly [string, string]>
  lines: ReadonlyArray<string>
  mcpEnabled: boolean
  settingsTarget: Target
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
        {props.mcpEnabled ? null : (
          <Callout
            tone='wa'
            icon='tri'
            actions={
              <NavLink dest={props.settingsTarget} className='text-[13px] underline'>
                Open organisation settings
              </NavLink>
            }
          >
            Agents do not run until MCP is enabled for the organisation.
          </Callout>
        )}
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
