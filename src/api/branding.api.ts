import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Schemas } from '@/api/api.client'
import { brandingDbFor } from './mock/branding.db'
import { respond } from './mock/respond'

const SEND_MS = 500

let actions = 100

export const brandingKeys = {
  one: (deploymentId: string) => ['branding', deploymentId] as const,
}

export const useGetBranding = (deploymentId: string) =>
  useQuery({
    queryKey: brandingKeys.one(deploymentId),
    queryFn: () => respond(brandingDbFor(deploymentId)),
  })

export const useSendBranding = (deploymentId: string) => {
  const queryClient = useQueryClient()
  const refresh = () =>
    void queryClient.invalidateQueries({ queryKey: brandingKeys.one(deploymentId) })

  return useMutation({
    mutationFn: async (branding: Schemas.Branding | null) => {
      await respond(null, SEND_MS)
      const db = brandingDbFor(deploymentId)
      actions += 1
      const actionId = `act_brand_${String(actions).padStart(4, '0')}`
      db.state = {
        branding,
        request: { action_id: actionId, created_at: new Date().toISOString(), status: 'Pending' },
      }

      const move = (after: number, status: Schemas.ActionStatus) =>
        setTimeout(() => {
          if (db.state.request?.action_id === actionId) {
            db.state = { ...db.state, request: { ...db.state.request, status } }
          }
          refresh()
        }, after)

      move(1500, { Pulled: { agent_id: 'herald-fr-par-1', at: new Date().toISOString() } })
      move(3500, { Published: { at: new Date().toISOString() } })

      return respond(null, 0)
    },
    onSuccess: refresh,
  })
}
