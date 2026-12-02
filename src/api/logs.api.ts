import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { groupLogs, searchLogs } from '@/data/observability/log-search'
import type { LogQuery } from '@/data/observability/log-search'
import { toLogLine } from '@/data/observability/log-events'
import { MINUTE } from '@/data/observability/seeded'
import { logsDb } from './mock/logs.db'
import { respond } from './mock/respond'

export const logKeys = {
  history: (openedAt: number) => ['logs', 'history', openedAt] as const,
  search: (deploymentId: string, openedAt: number, query: LogQuery) =>
    ['logs', 'search', deploymentId, openedAt, query] as const,
  groups: (openedAt: number, query: LogQuery) => ['logs', 'groups', openedAt, query] as const,
  actions: (deploymentId: string, openedAt: number) =>
    ['logs', 'actions', deploymentId, openedAt] as const,
}

export const useGetLogHistory = (openedAt: number) =>
  useQuery({
    queryKey: logKeys.history(openedAt),
    queryFn: () =>
      respond(
        logsDb
          .eventsAt(openedAt)
          .filter((event) => event.at >= openedAt - 60 * MINUTE)
          .map(toLogLine)
      ),
  })

export const useSearchLogs = (deploymentId: string, openedAt: number, query: LogQuery) =>
  useQuery({
    queryKey: logKeys.search(deploymentId, openedAt, query),
    queryFn: () => respond(searchLogs(logsDb.eventsAt(openedAt), query, deploymentId)),
    placeholderData: keepPreviousData,
  })

export const useGroupLogs = (openedAt: number, query: LogQuery, enabled: boolean) =>
  useQuery({
    queryKey: logKeys.groups(openedAt, query),
    queryFn: () => respond(groupLogs(logsDb.eventsAt(openedAt), query)),
    placeholderData: keepPreviousData,
    enabled,
  })

export const useGetDeploymentActions = (deploymentId: string, openedAt: number) =>
  useQuery({
    queryKey: logKeys.actions(deploymentId, openedAt),
    queryFn: () => respond(logsDb.actionsAt(openedAt, deploymentId)),
  })
