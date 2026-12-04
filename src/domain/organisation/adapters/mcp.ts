import type { Schemas } from '@/api/api.client'

export const MCP_OFF_TITLE = 'Turn off AI agents?'
export const MCP_OFF_BODY =
  'Agents stop working on every deployment of this organisation. Nothing is deleted.'
export const MCP_COPY =
  "Lets AI agents act on this organisation's deployments through MCP. Agents do not run on any deployment while this is off."

export const mcpChange = (enabled: boolean): Schemas.UpdateOrganisationRequest => ({
  mcp_enabled: enabled,
})

export const mcpToggleStep = (next: boolean): 'apply' | 'confirm' => (next ? 'apply' : 'confirm')

export const mcpDisabled = (state: { allowed: boolean; saving: boolean; ready: boolean }) =>
  !state.allowed || state.saving || !state.ready
