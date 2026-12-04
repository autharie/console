import type { Schemas } from '@/api/api.client'

export type EventGroup = { group: string; names: string[] }

export function groupEvents(events: ReadonlyArray<Schemas.WebhookEventInfo>): EventGroup[] {
  const groups: EventGroup[] = []
  for (const event of events) {
    const found = groups.find((g) => g.group === event.group)
    if (found) found.names.push(event.name)
    else groups.push({ group: event.group, names: [event.name] })
  }
  return groups
}

export function isRealmAllowed(realms: ReadonlyArray<string>, name: string | undefined): boolean {
  return name !== undefined && realms.includes(name)
}
