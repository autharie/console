import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { stepsFor } from '@/data/deployment-extras/settings'
import { subscriptionOf, tierByCode } from '@/data/deployment-extras/tiers'
import { OFFERS } from '@/data/fixtures'
import { deploymentSettingsDbFor } from './mock/deployment-settings.db'
import { respond } from './mock/respond'

const STEP_MS = 5000
const TIER_MS = 900
const UPGRADE_SETTINGS_MS = 600
const START_UPGRADE_MS = 700

export const deploymentSettingsKeys = {
  one: (deploymentId: string) => ['deployment-settings', deploymentId] as const,
}

const now = () => new Date().toISOString()

export const useGetDeploymentSettings = (deploymentId: string) =>
  useQuery({
    queryKey: deploymentSettingsKeys.one(deploymentId),
    queryFn: () => respond(deploymentSettingsDbFor(deploymentId)),
  })

export const useChangeTier = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (code: string) => {
      await respond(null, TIER_MS)
      const db = deploymentSettingsDbFor(deploymentId)
      const tier = tierByCode(code)
      const resources = OFFERS.find((entry) => entry.offer === tier.offer)?.resources
      db.subscription = subscriptionOf(tier, now())
      db.deployment = {
        ...db.deployment,
        offer: tier.offer,
        resources: resources ?? db.deployment.resources,
        updated_at: now(),
      }
      return respond(null, 0)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: deploymentSettingsKeys.one(deploymentId) }),
  })
}

export const useSaveUpgradeSettings = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (request: Schemas.SetUpgradeSettingsRequest) => {
      await respond(null, UPGRADE_SETTINGS_MS)
      const db = deploymentSettingsDbFor(deploymentId)
      const window = request.maintenance_window
      db.deployment = {
        ...db.deployment,
        auto_upgrade: request.auto_upgrade,
        maintenance_window: window
          ? {
              day: window.day,
              start: window.start,
              duration: window.minutes,
              timezone: window.timezone,
            }
          : null,
        updated_at: now(),
      }
      return respond(null, 0)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: deploymentSettingsKeys.one(deploymentId) }),
  })
}

export const useStartUpgrade = (deploymentId: string) => {
  const queryClient = useQueryClient()
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: deploymentSettingsKeys.one(deploymentId) })

  return useMutation({
    mutationFn: async (version: string) => {
      await respond(null, START_UPGRADE_MS)
      const db = deploymentSettingsDbFor(deploymentId)
      const steps = stepsFor(db.releases, version)
      db.inFlight = {
        from: db.deployment.version,
        target: version,
        steps,
        current: db.deployment.version,
        started_at: now(),
      }

      steps.forEach((step, index) => {
        setTimeout(
          () => {
            if (db.inFlight?.target === version) db.inFlight = { ...db.inFlight, current: step }
            refresh()
          },
          (index + 1) * STEP_MS
        )
      })

      setTimeout(
        () => {
          db.inFlight = null
          db.deployment = { ...db.deployment, version, updated_at: now() }
          refresh()
        },
        steps.length * STEP_MS + 1500
      )

      return respond(null, 0)
    },
    onSuccess: refresh,
  })
}

export const useMarkDeploymentDeleting = (deploymentId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const db = deploymentSettingsDbFor(deploymentId)
      db.deployment = { ...db.deployment, status: 'deleting' }
      return respond(null)
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: deploymentSettingsKeys.one(deploymentId) }),
  })
}
