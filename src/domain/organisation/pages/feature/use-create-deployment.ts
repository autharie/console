import { useCan, useLatestRelease, useOrganisationOffers } from '@/api/organisation.api'
import { useAddDeployment } from '@/api/shared.api'
import { toast } from '@/components/mockup/layer'
import { rememberCreated } from '@/domain/deployment/logic/admin-account'
import { deploymentPath, go, orgPath } from '@/lib/nav'

import type { Placement } from '../../adapters/placement'
import { deploymentRequest } from '../../adapters/funnel'
import { PERM, missingPermissionMessage } from '../../adapters/permissions'
import { toastError } from './toast-error'

const NO_RELEASE =
  'No FerrisKey release is available on this installation yet. An operator can publish one in Platform, Releases.'

const NO_OFFER = 'No offer is available yet. Ask a platform operator.'

export function useCreateDeployment(orgId: string) {
  const release = useLatestRelease()
  const latest = release.data ?? null
  const offersQuery = useOrganisationOffers(orgId)
  const offers = offersQuery.data ?? []
  const canCreate = useCan(orgId, PERM.createInstances)
  const addDeployment = useAddDeployment()

  const blocked = !canCreate
    ? missingPermissionMessage('create deployments')
    : release.isSuccess && latest === null
      ? NO_RELEASE
      : offersQuery.isSuccess && offers.length === 0
        ? NO_OFFER
        : undefined

  const create = (name: string, placement: Placement, done: () => void) => {
    if (addDeployment.isPending || blocked || !placement.ready) return
    if (!name) return toast('Name is required')
    const request = deploymentRequest(orgId, name, latest, placement.offer, placement)
    if (!request) return toast('The latest release is still loading, try again in a moment')
    addDeployment.mutate(request, {
      onSuccess: (created) => {
        if (created) rememberCreated(created.id)
        done()
        go(created ? deploymentPath(orgId, created.id, 'overview') : orgPath(orgId, 'deployments'))
        toast(`${name} is being created`)
      },
      onError: toastError,
    })
  }

  return {
    offers,
    offersQuery,
    latest,
    blocked,
    canCreate,
    pending: addDeployment.isPending,
    create,
  }
}
