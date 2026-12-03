import { useEffect } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import type { BackupSchedule, DeploymentToggles, GeneralSettings } from '@/domain/deployment/types'
import type { Deployment } from '@/domain/shared/types'

import * as db from './mock/deployment.db'
import { useDeployments } from './shared.api'

export const deploymentKeys = {
  all: ['deployment'] as const,
  state: (id: string) => ['deployment', 'state', id] as const,
  logs: (query: db.LogQuery) => ['deployment', 'logs', query] as const,
  logsAll: ['deployment', 'logs'] as const,
  traces: ['deployment', 'traces'] as const,
}

function useDbSync() {
  const client = useQueryClient()
  useEffect(
    () =>
      db.subscribeDeploymentDb(
        () => void client.invalidateQueries({ queryKey: deploymentKeys.all })
      ),
    [client]
  )
}

export function useDeploymentState(deploymentId: string) {
  useDbSync()
  return useQuery({
    queryKey: deploymentKeys.state(deploymentId),
    queryFn: () => db.getDeploymentState(deploymentId),
  })
}

export function useDeployment(deploymentId: string): Deployment | undefined {
  return useDeployments().data?.find((d) => d.id === deploymentId)
}

export const useSaveGeneral = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (settings: GeneralSettings) => db.saveGeneral(deploymentId, settings),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useSetToggle = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { key: keyof DeploymentToggles; on: boolean }) =>
      db.setToggle(deploymentId, v.key, v.on),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useSaveSchedule = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (schedule: BackupSchedule) => db.saveSchedule(deploymentId, schedule),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useTakeSnapshot = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => db.takeSnapshot(deploymentId),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useVerifySnapshot = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (snapshotId: string) => db.verifySnapshot(deploymentId, snapshotId),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useSetRestored = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (name: string | null) => db.setRestored(deploymentId, name),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useAddCidr = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (v: { range: string; label: string }) => db.addCidr(deploymentId, v.range, v.label),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useRemoveCidr = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (cidrId: string) => db.removeCidr(deploymentId, cidrId),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useIssueGrant = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (duration: string) => db.issueGrant(deploymentId, duration),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export const useRevokeGrant = (deploymentId: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (grantId: string) => db.revokeGrant(deploymentId, grantId),
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.all }),
  })
}

export function useLogs(query: db.LogQuery) {
  return useQuery({
    queryKey: deploymentKeys.logs(query),
    queryFn: () => db.queryLogs(query),
    placeholderData: keepPreviousData,
  })
}

export const useTickLogs = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.tickLogs,
    onSuccess: () => client.invalidateQueries({ queryKey: deploymentKeys.logsAll }),
  })
}

export const useExportLogs = () => useMutation({ mutationFn: db.exportLogs })

export const locateLine = db.locateLine

export const useTraces = () => useQuery({ queryKey: deploymentKeys.traces, queryFn: db.listTraces })
