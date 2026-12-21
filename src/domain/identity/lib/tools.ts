import type { ServerRow } from '../adapters/agent-server'

export type ToolEntry = { name: string; phrase: string | undefined }

export type ToolGroup = { key: string; label: string; builtin: boolean; tools: ToolEntry[] }

const FERRISKEY: ReadonlyArray<readonly [string, string]> = [
  ['list_users', 'list and search users'],
  ['get_user', 'see a user'],
  ['get_user_roles', "see a user's roles"],
  ['list_user_sessions', "see a user's sessions"],
  ['create_user', 'create a user'],
  ['update_user', "change a user's name or email"],
  ['enable_user', 'enable a user'],
  ['disable_user', 'disable a user'],
  ['unlock_user', 'unlock a user'],
  ['require_user_actions', 'ask a user to act at next sign-in'],
  ['revoke_user_session', 'sign a user out of a session'],
  ['list_roles', 'list the roles'],
  ['assign_role', 'give a user a role'],
  ['unassign_role', 'take a role from a user'],
  ['list_clients', 'list the applications'],
  ['get_client', 'see an application'],
  ['list_organisations', 'list the organisations'],
  ['list_groups', "list an organisation's groups"],
  ['list_group_members', "list a group's members"],
  ['add_group_member', 'add a user to a group'],
  ['remove_group_member', 'remove a user from a group'],
  ['list_webhooks', 'list the webhooks'],
  ['list_security_events', 'read the security log'],
  ['list_realms', 'list the realms'],
]

const PHRASE_MAX = 60

export function phraseOfDescription(description: string | undefined): string | undefined {
  const first = description
    ?.split(/(?<=\.)\s/)[0]
    ?.trim()
    .replace(/\.$/, '')
  if (!first || first.length > PHRASE_MAX) return undefined
  return first.charAt(0).toLowerCase() + first.slice(1)
}

export function toolGroups(servers: ReadonlyArray<ServerRow>): ToolGroup[] {
  const builtin: ToolGroup = {
    key: 'ferriskey',
    label: 'FerrisKey',
    builtin: true,
    tools: FERRISKEY.map(([name, phrase]) => ({ name, phrase })),
  }
  const custom = servers
    .filter((server) => server.enabled && server.toolList.length > 0)
    .map((server) => ({
      key: server.id,
      label: server.name,
      builtin: false,
      tools: server.toolList.map((tool) => ({
        name: tool.name,
        phrase: phraseOfDescription(tool.description),
      })),
    }))
  return [builtin, ...custom]
}

export function phraseLookup(groups: ReadonlyArray<ToolGroup>) {
  const phrases = new Map<string, string>()
  for (const group of groups) {
    for (const tool of group.tools) {
      if (tool.phrase && !phrases.has(tool.name)) phrases.set(tool.name, tool.phrase)
    }
  }
  return (name: string) => phrases.get(name)
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const allToolNames = (groups: ReadonlyArray<ToolGroup>) => [
  ...new Set(groups.flatMap((group) => group.tools.map((tool) => tool.name))),
]
